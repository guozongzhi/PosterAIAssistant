package main

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/go-rod/rod"
	"github.com/go-rod/rod/lib/proto"
	"github.com/sirupsen/logrus"
	"github.com/xpzouying/headless_browser"
	"github.com/xpzouying/xiaohongshu-mcp/browser"
	"github.com/xpzouying/xiaohongshu-mcp/configs"
	"github.com/xpzouying/xiaohongshu-mcp/cookies"
	"github.com/xpzouying/xiaohongshu-mcp/pkg/downloader"
	"github.com/xpzouying/xiaohongshu-mcp/pkg/xhsutil"
	"github.com/xpzouying/xiaohongshu-mcp/xiaohongshu"
)

// XiaohongshuService 小红书业务服务
type XiaohongshuService struct {
	browser         *headless_browser.Browser
	loginMu         sync.Mutex
	activeLoginPage *rod.Page
}

// NewXiaohongshuService 创建小红书服务实例
func NewXiaohongshuService() *XiaohongshuService {
	// 懒加载或预加载浏览器
	return &XiaohongshuService{
		browser: newBrowser(),
	}
}

// 所有 DTO 类型已移至 types.go

// DeleteCookies 删除 cookies 文件，用于登录重置
func (s *XiaohongshuService) DeleteCookies(ctx context.Context) error {
	cookiePath := cookies.GetCookiesFilePath()
	cookieLoader := cookies.NewLoadCookie(cookiePath)
	return cookieLoader.DeleteCookies()
}

// ImportCookiesFromString 接受浏览器 document.cookie 格式字符串并保存为 cookies.json
// 格式: "key1=val1; key2=val2; key3=val3"
func (s *XiaohongshuService) ImportCookiesFromString(cookieStr string) error {
	// 清洗：去除两端可能的引号 (常见于复制时的误带)
	cookieStr = strings.Trim(cookieStr, "\"' ")
	// 清洗：移除控制台截断可能引入的省略号 …
	cookieStr = strings.ReplaceAll(cookieStr, "…", "")

	type simpleCookie struct {
		Name     string  `json:"name"`
		Value    string  `json:"value"`
		Domain   string  `json:"domain"`
		Path     string  `json:"path"`
		Secure   bool    `json:"secure"`
		HTTPOnly bool    `json:"httpOnly"`
		SameSite string  `json:"sameSite"`
		Expires  float64 `json:"expires"`
	}

	var cookieList []*simpleCookie
	for _, pair := range strings.Split(cookieStr, ";") {
		pair = strings.TrimSpace(pair)
		if pair == "" {
			continue
		}
		idx := strings.IndexByte(pair, '=')
		if idx < 0 {
			continue
		}
		name := strings.TrimSpace(pair[:idx])
		value := strings.TrimSpace(pair[idx+1:])
		if name == "" {
			continue
		}
		isHttpOnly := false
		if name == "web_session" || name == "a1" || name == "webid" || strings.Contains(strings.ToLower(name), "session") || strings.Contains(strings.ToLower(name), "token") {
			isHttpOnly = true
		}

		cookieList = append(cookieList, &simpleCookie{
			Name:     name,
			Value:    value,
			Domain:   ".xiaohongshu.com",
			Path:     "/",
			Secure:   true,
			HTTPOnly: isHttpOnly,
			SameSite: "None",
			Expires:  float64(time.Now().Add(30 * 24 * time.Hour).Unix()),
		})
	}

	// 移除过度严格的数量拦截，只要有核心字段传入，交由框架自动校验有效性

	data, err := json.Marshal(cookieList)
	if err != nil {
		return fmt.Errorf("序列化 cookie 失败: %w", err)
	}

	cookiePath := cookies.GetCookiesFilePath()
	cookieLoader := cookies.NewLoadCookie(cookiePath)
	if err := cookieLoader.SaveCookies(data); err != nil {
		return fmt.Errorf("保存 cookie 文件失败: %w", err)
	}

	// 立即同步到当前浏览器实例（如果有）
	_ = s.withBrowserPage(func(page *rod.Page) error {
		params := make([]*proto.NetworkCookieParam, 0, len(cookieList))
		for _, ck := range cookieList {
			params = append(params, &proto.NetworkCookieParam{
				Name:     ck.Name,
				Value:    ck.Value,
				Domain:   ck.Domain,
				Path:     ck.Path,
				Secure:   ck.Secure,
				HTTPOnly: ck.HTTPOnly,
				SameSite: proto.NetworkCookieSameSite(ck.SameSite),
				Expires:  proto.TimeSinceEpoch(ck.Expires),
			})
		}
		return page.Browser().SetCookies(params)
	})

	logrus.Infof("ImportCookiesFromString: 成功导入并同步 %d 个 Cookie", len(cookieList))
	return nil
}


// Logout 退出登录
func (s *XiaohongshuService) Logout(ctx context.Context) error {
	// 1. 关闭任何活跃的登录页面
	s.loginMu.Lock()
	if s.activeLoginPage != nil {
		_ = s.activeLoginPage.Close()
		s.activeLoginPage = nil
	}
	s.loginMu.Unlock()

	// 2. 清除浏览器内存中的 Cookie
	s.loginMu.Lock()
	if s.browser != nil {
		tmpPage := s.browser.NewPage()
		_ = tmpPage.Browser().SetCookies(nil)
		_ = tmpPage.Close()
	}
	s.loginMu.Unlock()

	// 3. 删除物理 Cookie 文件
	return s.DeleteCookies(ctx)
}

// CheckLoginStatus 检查登录状态
func (s *XiaohongshuService) CheckLoginStatus(ctx context.Context) (*LoginStatusResponse, error) {
	s.loginMu.Lock()
	if s.browser == nil {
		s.browser = newBrowser()
	}
	s.loginMu.Unlock()

	// 尝试创建一个新页面，如果失败则尝试重启浏览器
	var page *rod.Page
	err := func() (err error) {
		defer func() {
			if r := recover(); r != nil {
				err = fmt.Errorf("browser panic: %v", r)
			}
		}()
		page = s.browser.NewPage()
		return nil
	}()

	if err != nil || page == nil {
		logrus.Warnf("浏览器连接似乎已断开，尝试重启: %v", err)
		s.loginMu.Lock()
		if s.browser != nil {
			s.browser.Close()
		}
		s.browser = newBrowser()
		s.loginMu.Unlock()
		
		// 再次尝试
		page = s.browser.NewPage()
	}
	defer page.Close()

	loginAction := xiaohongshu.NewLogin(page)

	isLoggedIn, err := loginAction.CheckLoginStatus(ctx)
	if err != nil {
		return nil, err
	}

	response := &LoginStatusResponse{
		IsLoggedIn: isLoggedIn,
		Username:   configs.Username, // Default placeholder
	}

	return response, nil
}

// GetLoginQrcode 获取登录的扫码二维码
func (s *XiaohongshuService) GetLoginQrcode(ctx context.Context) (*LoginQrcodeResponse, error) {
	s.loginMu.Lock()
	if s.activeLoginPage != nil {
		_ = s.activeLoginPage.Close()
		s.activeLoginPage = nil
	}
	page := s.browser.NewPage()
	s.activeLoginPage = page
	s.loginMu.Unlock()

	deferFunc := func() {
		s.loginMu.Lock()
		defer s.loginMu.Unlock()
		if s.activeLoginPage == page {
			_ = page.Close()
			s.activeLoginPage = nil
		}
	}

	loginAction := xiaohongshu.NewLogin(page)

	img, loggedIn, err := loginAction.FetchQrcodeImage(ctx)
	if err != nil || loggedIn {
		defer deferFunc()
	}
	if err != nil {
		return nil, err
	}

	timeout := 4 * time.Minute

	if !loggedIn {
		go func() {
			ctxTimeout, cancel := context.WithTimeout(context.Background(), timeout)
			defer cancel()
			defer deferFunc()

			if loginAction.WaitForLogin(ctxTimeout) {
				if er := s.saveCookies(page); er != nil {
					logrus.Errorf("failed to save cookies: %v", er)
				}
			}
		}()
	}

	return &LoginQrcodeResponse{
		Timeout: func() string {
			if loggedIn {
				return "0s"
			}
			return timeout.String()
		}(),
		Img:        img,
		IsLoggedIn: loggedIn,
	}, nil
}

// PublishContent 发布内容
func (s *XiaohongshuService) PublishContent(ctx context.Context, req *PublishRequest) (*PublishResponse, error) {
	// 验证标题长度（小红书限制：最大20个字）
	if xhsutil.CalcTitleLength(req.Title) > 20 {
		return nil, fmt.Errorf("标题长度超过限制")
	}

	// 处理图片：下载URL图片或使用本地路径
	imagePaths, err := s.processImages(req.Images)
	if err != nil {
		return nil, err
	}

	// 解析定时发布时间
	var scheduleTime *time.Time
	if req.ScheduleAt != "" {
		t, err := time.Parse(time.RFC3339, req.ScheduleAt)
		if err != nil {
			return nil, fmt.Errorf("定时发布时间格式错误，请使用 ISO8601 格式: %v", err)
		}

		// 校验定时发布时间范围：1小时至14天
		now := time.Now()
		minTime := now.Add(1 * time.Hour)
		maxTime := now.Add(14 * 24 * time.Hour)

		if t.Before(minTime) {
			return nil, fmt.Errorf("定时发布时间必须至少在1小时后，当前设置: %s，最早可选: %s",
				t.Format("2006-01-02 15:04"), minTime.Format("2006-01-02 15:04"))
		}
		if t.After(maxTime) {
			return nil, fmt.Errorf("定时发布时间不能超过14天，当前设置: %s，最晚可选: %s",
				t.Format("2006-01-02 15:04"), maxTime.Format("2006-01-02 15:04"))
		}

		scheduleTime = &t
		logrus.Infof("设置定时发布时间: %s", t.Format("2006-01-02 15:04"))
	}

	// 构建发布内容
	content := xiaohongshu.PublishImageContent{
		Title:        req.Title,
		Content:      req.Content,
		Tags:         req.Tags,
		ImagePaths:   imagePaths,
		ScheduleTime: scheduleTime,
		IsOriginal:   req.IsOriginal,
		Visibility:   req.Visibility,
		Products:     req.Products,
	}

	// 执行发布
	if err := s.publishContent(ctx, content); err != nil {
		logrus.Errorf("发布内容失败: title=%s %v", content.Title, err)
		return nil, err
	}

	response := &PublishResponse{
		Title:   req.Title,
		Content: req.Content,
		Images:  len(imagePaths),
		Status:  "发布完成",
	}

	return response, nil
}

// processImages 处理图片列表，支持URL下载和本地路径
func (s *XiaohongshuService) processImages(images []string) ([]string, error) {
	processor := downloader.NewImageProcessor()
	return processor.ProcessImages(images)
}

// publishContent 执行内容发布
func (s *XiaohongshuService) publishContent(ctx context.Context, content xiaohongshu.PublishImageContent) error {
	return s.withBrowserPage(func(page *rod.Page) error {
		action, err := xiaohongshu.NewPublishImageAction(page)
		if err != nil {
			return err
		}
		return action.Publish(ctx, content)
	})
}

// PublishVideo 发布视频（本地文件）
func (s *XiaohongshuService) PublishVideo(ctx context.Context, req *PublishVideoRequest) (*PublishVideoResponse, error) {
	// 标题长度校验（小红书限制：最大20个字）
	if xhsutil.CalcTitleLength(req.Title) > 20 {
		return nil, fmt.Errorf("标题长度超过限制")
	}

	// 本地视频文件校验
	if req.Video == "" {
		return nil, fmt.Errorf("必须提供本地视频文件")
	}
	if _, err := os.Stat(req.Video); err != nil {
		return nil, fmt.Errorf("视频文件不存在或不可访问: %v", err)
	}

	// 解析定时发布时间
	var scheduleTime *time.Time
	if req.ScheduleAt != "" {
		t, err := time.Parse(time.RFC3339, req.ScheduleAt)
		if err != nil {
			return nil, fmt.Errorf("定时发布时间格式错误，请使用 ISO8601 格式: %v", err)
		}

		// 校验定时发布时间范围：1小时至14天
		now := time.Now()
		minTime := now.Add(1 * time.Hour)
		maxTime := now.Add(14 * 24 * time.Hour)

		if t.Before(minTime) {
			return nil, fmt.Errorf("定时发布时间必须至少在1小时后，当前设置: %s，最早可选: %s",
				t.Format("2006-01-02 15:04"), minTime.Format("2006-01-02 15:04"))
		}
		if t.After(maxTime) {
			return nil, fmt.Errorf("定时发布时间不能超过14天，当前设置: %s，最晚可选: %s",
				t.Format("2006-01-02 15:04"), maxTime.Format("2006-01-02 15:04"))
		}

		scheduleTime = &t
		logrus.Infof("设置定时发布时间: %s", t.Format("2006-01-02 15:04"))
	}

	// 构建发布内容
	content := xiaohongshu.PublishVideoContent{
		Title:        req.Title,
		Content:      req.Content,
		Tags:         req.Tags,
		VideoPath:    req.Video,
		ScheduleTime: scheduleTime,
		Visibility:   req.Visibility,
		Products:     req.Products,
	}

	// 执行发布
	if err := s.publishVideo(ctx, content); err != nil {
		return nil, err
	}

	resp := &PublishVideoResponse{
		Title:   req.Title,
		Content: req.Content,
		Video:   req.Video,
		Status:  "发布完成",
	}
	return resp, nil
}

// publishVideo 执行视频发布
func (s *XiaohongshuService) publishVideo(ctx context.Context, content xiaohongshu.PublishVideoContent) error {
	return s.withBrowserPage(func(page *rod.Page) error {
		action, err := xiaohongshu.NewPublishVideoAction(page)
		if err != nil {
			return err
		}
		return action.PublishVideo(ctx, content)
	})
}

// ListFeeds 获取首页 Feeds 列表
func (s *XiaohongshuService) ListFeeds(ctx context.Context, category string) (*FeedsListResponse, error) {
	// 映射分类到 channel_id
	channelID := s.mapCategoryToChannelID(category)

	var feeds []xiaohongshu.Feed
	var err error

	err = s.withBrowserPage(func(page *rod.Page) error {
		// 创建 Feeds 列表 action
		action := xiaohongshu.NewFeedsListAction(page, channelID)
		// 获取 Feeds 列表
		feeds, err = action.GetFeedsList(ctx)
		return err
	})

	if err != nil {
		logrus.Errorf("获取 Feeds 列表失败: %v", err)
		return nil, err
	}

	response := &FeedsListResponse{
		Feeds: feeds,
		Count: len(feeds),
	}

	return response, nil
}

func (s *XiaohongshuService) mapCategoryToChannelID(category string) string {
	mapping := map[string]string{
		"全部": "homefeed.recommend_v3",
		"推荐": "homefeed.recommend_v3",
		"穿搭": "homefeed.fashion_v3",
		"美妆": "homefeed.cosmetics_v3",
		"彩妆": "homefeed.cosmetics_v3",
		"美食": "homefeed.food_v3",
		"旅行": "homefeed.travel_v3",
		"健身": "homefeed.fitness_v3",
		"数码": "homefeed.digital_v3",
		"科技": "homefeed.tech_v3",
		"影视": "homefeed.movie_and_tv_v3",
		"职场": "homefeed.career_v3",
		"萌宠": "homefeed.pet_v3",
		"情感": "homefeed.emotion_v3",
		"家居": "homefeed.home_v3",
		"游戏": "homefeed.game_v3",
	}

	if id, ok := mapping[category]; ok {
		return id
	}
	return "homefeed.recommend_v3"
}

func (s *XiaohongshuService) SearchFeeds(ctx context.Context, keyword string, filters ...xiaohongshu.FilterOption) (*FeedsListResponse, error) {
	var feeds []xiaohongshu.Feed
	var err error

	err = s.withBrowserPage(func(page *rod.Page) error {
		action := xiaohongshu.NewSearchAction(page)
		feeds, err = action.Search(ctx, keyword, filters...)
		return err
	})

	if err != nil {
		return nil, err
	}

	response := &FeedsListResponse{
		Feeds: feeds,
		Count: len(feeds),
	}

	return response, nil
}

// GetFeedDetail 获取Feed详情
func (s *XiaohongshuService) GetFeedDetail(ctx context.Context, feedID, xsecToken string, loadAllComments bool) (*FeedDetailResponse, error) {
	return s.GetFeedDetailWithConfig(ctx, feedID, xsecToken, loadAllComments, xiaohongshu.DefaultCommentLoadConfig())
}

// GetFeedDetailWithConfig 使用配置获取Feed详情
func (s *XiaohongshuService) GetFeedDetailWithConfig(ctx context.Context, feedID, xsecToken string, loadAllComments bool, config xiaohongshu.CommentLoadConfig) (*FeedDetailResponse, error) {
	var result *xiaohongshu.FeedDetailResponse
	var err error

	err = s.withBrowserPage(func(page *rod.Page) error {
		// 创建 Feed 详情 action
		action := xiaohongshu.NewFeedDetailAction(page)
		// 获取 Feed 详情
		result, err = action.GetFeedDetailWithConfig(ctx, feedID, xsecToken, loadAllComments, config)
		return err
	})

	if err != nil {
		return nil, err
	}

	return &FeedDetailResponse{
		FeedID: feedID,
		Data:   result,
	}, nil
}

// UserProfile 获取用户信息
func (s *XiaohongshuService) UserProfile(ctx context.Context, userID, xsecToken string) (*UserProfileResponse, error) {
	var result *xiaohongshu.UserProfileResponse
	var err error

	err = s.withBrowserPage(func(page *rod.Page) error {
		action := xiaohongshu.NewUserProfileAction(page)
		result, err = action.UserProfile(ctx, userID, xsecToken)
		return err
	})

	if err != nil {
		return nil, err
	}
	response := &UserProfileResponse{
		UserBasicInfo: result.UserBasicInfo,
		Interactions:  result.Interactions,
		Feeds:         result.Feeds,
	}

	return response, nil

}

// PostCommentToFeed 发表评论到Feed
func (s *XiaohongshuService) PostCommentToFeed(ctx context.Context, feedID, xsecToken, content string) (*PostCommentResponse, error) {
	err := s.withBrowserPage(func(page *rod.Page) error {
		action := xiaohongshu.NewCommentFeedAction(page)
		return action.PostComment(ctx, feedID, xsecToken, content)
	})

	if err != nil {
		return nil, err
	}

	return &PostCommentResponse{FeedID: feedID, Success: true, Message: "评论发表成功"}, nil
}

// LikeFeed 点赞笔记
func (s *XiaohongshuService) LikeFeed(ctx context.Context, feedID, xsecToken string) (*ActionResult, error) {
	err := s.withBrowserPage(func(page *rod.Page) error {
		action := xiaohongshu.NewLikeAction(page)
		return action.Like(ctx, feedID, xsecToken)
	})

	if err != nil {
		return nil, err
	}
	return &ActionResult{FeedID: feedID, Success: true, Message: "点赞成功或已点赞"}, nil
}

// UnlikeFeed 取消点赞笔记
func (s *XiaohongshuService) UnlikeFeed(ctx context.Context, feedID, xsecToken string) (*ActionResult, error) {
	err := s.withBrowserPage(func(page *rod.Page) error {
		action := xiaohongshu.NewLikeAction(page)
		return action.Unlike(ctx, feedID, xsecToken)
	})

	if err != nil {
		return nil, err
	}
	return &ActionResult{FeedID: feedID, Success: true, Message: "取消点赞成功或未点赞"}, nil
}

// FavoriteFeed 收藏笔记
func (s *XiaohongshuService) FavoriteFeed(ctx context.Context, feedID, xsecToken string) (*ActionResult, error) {
	err := s.withBrowserPage(func(page *rod.Page) error {
		action := xiaohongshu.NewFavoriteAction(page)
		return action.Favorite(ctx, feedID, xsecToken)
	})

	if err != nil {
		return nil, err
	}
	return &ActionResult{FeedID: feedID, Success: true, Message: "收藏成功或已收藏"}, nil
}

// UnfavoriteFeed 取消收藏笔记
func (s *XiaohongshuService) UnfavoriteFeed(ctx context.Context, feedID, xsecToken string) (*ActionResult, error) {
	err := s.withBrowserPage(func(page *rod.Page) error {
		action := xiaohongshu.NewFavoriteAction(page)
		return action.Unfavorite(ctx, feedID, xsecToken)
	})

	if err != nil {
		return nil, err
	}
	return &ActionResult{FeedID: feedID, Success: true, Message: "取消收藏成功或未收藏"}, nil
}

// ReplyCommentToFeed 回复指定评论
func (s *XiaohongshuService) ReplyCommentToFeed(ctx context.Context, feedID, xsecToken, commentID, userID, content string) (*ReplyCommentResponse, error) {
	err := s.withBrowserPage(func(page *rod.Page) error {
		action := xiaohongshu.NewCommentFeedAction(page)
		return action.ReplyToComment(ctx, feedID, xsecToken, commentID, userID, content)
	})

	if err != nil {
		return nil, err
	}

	return &ReplyCommentResponse{
		FeedID:          feedID,
		TargetCommentID: commentID,
		TargetUserID:    userID,
		Success:         true,
		Message:         "评论回复成功",
	}, nil
}

func newBrowser() *headless_browser.Browser {
	return browser.NewBrowser(configs.IsHeadless(), browser.WithBinPath(configs.GetBinPath()))
}

// withBrowserPage 执行需要浏览器页面的操作的通用函数
func (s *XiaohongshuService) withBrowserPage(fn func(*rod.Page) error) error {
	page := s.browser.NewPage()
	defer page.Close()

	return fn(page)
}

func (s *XiaohongshuService) saveCookies(page *rod.Page) error {
	cks, err := page.Browser().GetCookies()
	if err != nil {
		return err
	}

	data, err := json.Marshal(cks)
	if err != nil {
		return err
	}

	cookieLoader := cookies.NewLoadCookie(cookies.GetCookiesFilePath())
	if err := cookieLoader.SaveCookies(data); err != nil {
		return err
	}

	// 同步更新当前运行的浏览器 cookies
	params := make([]*proto.NetworkCookieParam, 0, len(cks))
	for _, ck := range cks {
		params = append(params, &proto.NetworkCookieParam{
			Name:     ck.Name,
			Value:    ck.Value,
			Domain:   ck.Domain,
			Path:     ck.Path,
			Secure:   ck.Secure,
			HTTPOnly: ck.HTTPOnly,
			SameSite: ck.SameSite,
			Expires:  ck.Expires,
		})
	}
	return page.Browser().SetCookies(params)
}

func (s *XiaohongshuService) GetMyProfile(ctx context.Context) (*UserProfileResponse, error) {
	var result *xiaohongshu.UserProfileResponse
	var err error

	err = s.withBrowserPage(func(page *rod.Page) error {
		action := xiaohongshu.NewUserProfileAction(page)
		result, err = action.GetMyProfileViaSidebar(ctx)
		return err
	})

	if err != nil {
		return nil, err
	}

	response := &UserProfileResponse{
		UserBasicInfo: result.UserBasicInfo,
		Interactions:  result.Interactions,
		Feeds:         result.Feeds,
	}

	return response, nil
}
