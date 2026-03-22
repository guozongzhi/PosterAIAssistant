package xiaohongshu

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/go-rod/rod"
)

type UserProfileAction struct {
	page *rod.Page
}

func NewUserProfileAction(page *rod.Page) *UserProfileAction {
	pp := page.Timeout(15 * time.Second)
	return &UserProfileAction{page: pp}
}

// UserProfile 获取用户基本信息及帖子
func (u *UserProfileAction) UserProfile(ctx context.Context, userID, xsecToken string) (*UserProfileResponse, error) {
	page := u.page.Context(ctx)

	searchURL := makeUserProfileURL(userID, xsecToken)
	if err := page.Navigate(searchURL); err != nil {
		return nil, fmt.Errorf("导航至用户主页失败: %w", err)
	}
	_ = page.WaitLoad()

	return u.extractUserProfileData(page)
}

// extractUserProfileData 从页面中提取用户资料数据的通用方法
func (u *UserProfileAction) extractUserProfileData(page *rod.Page) (*UserProfileResponse, error) {
	if err := page.Wait(&rod.EvalOptions{JS: `() => window.__INITIAL_STATE__ !== undefined`}); err != nil {
		return nil, fmt.Errorf("等待 window.__INITIAL_STATE__ 失败: %w", err)
	}

	userDataResult, err := page.Eval(`() => {
		if (window.__INITIAL_STATE__ &&
		    window.__INITIAL_STATE__.user &&
		    window.__INITIAL_STATE__.user.userPageData) {
			const userPageData = window.__INITIAL_STATE__.user.userPageData;
			const data = userPageData.value !== undefined ? userPageData.value : userPageData._value;
			if (data) {
				return JSON.stringify(data);
			}
		}
		return "";
	}`)
	if err != nil {
		return nil, fmt.Errorf("执行用户数据提取脚本失败: %w", err)
	}
	userDataResultStr := userDataResult.Value.Str()

	if userDataResultStr == "" {
		return nil, fmt.Errorf("user.userPageData.value not found in __INITIAL_STATE__")
	}

	// 2. 获取用户帖子：window.__INITIAL_STATE__.user.notes.value
	notesResult, err := page.Eval(`() => {
		if (window.__INITIAL_STATE__ &&
		    window.__INITIAL_STATE__.user &&
		    window.__INITIAL_STATE__.user.notes) {
			const notes = window.__INITIAL_STATE__.user.notes;
			// 优先使用 value（getter），如果不存在则使用 _value（内部字段）
			const data = notes.value !== undefined ? notes.value : notes._value;
			if (data) {
				return JSON.stringify(data);
			}
		}
		return "";
	}`)
	if err != nil {
		return nil, fmt.Errorf("执行帖子数据提取脚本失败: %w", err)
	}
	notesResultStr := notesResult.Value.Str()

	if notesResultStr == "" {
		return nil, fmt.Errorf("user.notes.value not found in __INITIAL_STATE__")
	}

	// 解析用户信息
	var userPageData struct {
		Interactions []UserInteractions `json:"interactions"`
		BasicInfo    UserBasicInfo      `json:"basicInfo"`
	}
	if err := json.Unmarshal([]byte(userDataResultStr), &userPageData); err != nil {
		return nil, fmt.Errorf("failed to unmarshal userPageData: %w", err)
	}

	// 解析帖子数据（帖子为双重数组）
	var notesFeeds [][]Feed
	if err := json.Unmarshal([]byte(notesResultStr), &notesFeeds); err != nil {
		return nil, fmt.Errorf("failed to unmarshal notes: %w", err)
	}

	// 组装响应
	response := &UserProfileResponse{
		UserBasicInfo: userPageData.BasicInfo,
		Interactions:  userPageData.Interactions,
	}

	// 添加用户帖子（展平双重数组）
	for _, feeds := range notesFeeds {
		if len(feeds) != 0 {
			response.Feeds = append(response.Feeds, feeds...)
		}
	}

	return response, nil
}

func makeUserProfileURL(userID, xsecToken string) string {
	return fmt.Sprintf("https://www.xiaohongshu.com/user/profile/%s?xsec_token=%s&xsec_source=pc_note", userID, xsecToken)
}

func (u *UserProfileAction) GetMyProfileViaSidebar(ctx context.Context) (*UserProfileResponse, error) {
	page := u.page.Context(ctx)

	// 首先导航到主页/发现页
	navigate := NewNavigate(page)
	if err := navigate.ToExplorePage(ctx); err != nil {
		return nil, fmt.Errorf("failed to navigate to explore page: %w", err)
	}

	// 1. 优先尝试从 window.__INITIAL_STATE__.user.self 提取
	// 缩短等待时间，避免因背景活动（如视频）导致 WaitStable 永久挂起
	_ = page.WaitStable(300 * time.Millisecond)
	{
		selfResult, err := page.Eval(`() => {
			if (window.__INITIAL_STATE__ && window.__INITIAL_STATE__.user && window.__INITIAL_STATE__.user.self && window.__INITIAL_STATE__.user.self.value) {
				const self = window.__INITIAL_STATE__.user.self;
				const data = self.value !== undefined ? self.value : self._value;
				if (data) return JSON.stringify(data);
			}
			return "";
		}`)
		if err == nil && selfResult.Value.Str() != "" {
			var selfData struct {
				Nickname string `json:"nickname"`
				Images   string `json:"images"`
				RedId    string `json:"redId"`
				Gender   int    `json:"gender"`
			}
			if json.Unmarshal([]byte(selfResult.Value.Str()), &selfData) == nil && selfData.Nickname != "" {
				return &UserProfileResponse{
					UserBasicInfo: UserBasicInfo{
						Nickname: selfData.Nickname,
						Images:   selfData.Images,
						RedId:    selfData.RedId,
						Gender:   selfData.Gender,
					},
				}, nil
			}
		}
	}

	// 1.5 检查是否处于登录状态（如果页面包含登录弹窗或在登录页，则直接返回错误而非继续探测）
	isLogin, _, _ := page.Has("div.login-container, .login-box, .login-modal")
	if isLogin {
		return nil, fmt.Errorf("未登录或登录已过期")
	}

	// 2. 如果首页提取失败且确认已登录，回退到原始点击侧边栏逻辑
	if err := navigate.ToProfilePage(ctx); err != nil {
		return nil, fmt.Errorf("failed to navigate to profile page via sidebar: %w", err)
	}

	if err := page.WaitLoad(); err != nil {
		return nil, fmt.Errorf("等待个人主页加载失败: %w", err)
	}

	return u.extractUserProfileData(page)
}
