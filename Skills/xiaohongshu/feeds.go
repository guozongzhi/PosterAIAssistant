package xiaohongshu

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/go-rod/rod"
	"github.com/xpzouying/xiaohongshu-mcp/errors"
)

type FeedsListAction struct {
	page      *rod.Page
	channelID string
}

func NewFeedsListAction(page *rod.Page, channelID string) *FeedsListAction {
	return &FeedsListAction{page: page, channelID: channelID}
}

// GetFeedsList 获取页面的 Feed 列表数据
func (f *FeedsListAction) GetFeedsList(ctx context.Context) ([]Feed, error) {
	page := f.page.Context(ctx)

	targetURL := "https://www.xiaohongshu.com"
	// 如果有频道 ID，则跳转到 explore 页面
	// 注意：免登录状态下 explore 页面也能看到部分热帖
	if f.channelID != "" && f.channelID != "homefeed.recommend_v3" {
		targetURL = fmt.Sprintf("https://www.xiaohongshu.com/explore?channel_id=%s", f.channelID)
	}

	if err := page.Navigate(targetURL); err != nil {
		return nil, fmt.Errorf("failed to navigate to %s: %w", targetURL, err)
	}

	// 尝试等待稳定，但不强求 (防止被登录弹窗永久阻塞)
	_ = page.WaitStable(2 * time.Second)

	// 等待 __INITIAL_STATE__ 加载
	if err := page.Wait(&rod.EvalOptions{JS: `() => window.__INITIAL_STATE__ !== undefined`}); err != nil {
		return nil, fmt.Errorf("等待 window.__INITIAL_STATE__ 失败: %w", err)
	}

	resultObj, err := page.Eval(`() => {
		if (window.__INITIAL_STATE__ &&
		    window.__INITIAL_STATE__.feed &&
		    window.__INITIAL_STATE__.feed.feeds) {
			const feeds = window.__INITIAL_STATE__.feed.feeds;
			const feedsData = feeds.value !== undefined ? feeds.value : feeds._value;
			if (feedsData) {
				return JSON.stringify(feedsData);
			}
		}
		return "";
	}`)
	if err != nil {
		return nil, fmt.Errorf("执行 JS 提取失败: %w", err)
	}
	result := resultObj.Value.String()

	if result == "" {
		return nil, errors.ErrNoFeeds
	}

	var feeds []Feed
	if err := json.Unmarshal([]byte(result), &feeds); err != nil {
		return nil, fmt.Errorf("failed to unmarshal feeds: %w", err)
	}

	return feeds, nil
}
