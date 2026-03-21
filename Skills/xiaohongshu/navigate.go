package xiaohongshu

import (
	"context"
	"fmt"
	"time"

	"github.com/go-rod/rod"
	"github.com/go-rod/rod/lib/proto"
)

type NavigateAction struct {
	page *rod.Page
}

func NewNavigate(page *rod.Page) *NavigateAction {
	return &NavigateAction{page: page}
}

func (n *NavigateAction) ToExplorePage(ctx context.Context) error {
	page := n.page.Context(ctx)

	if err := page.Navigate("https://www.xiaohongshu.com/explore"); err != nil {
		return fmt.Errorf("导航到发现页失败: %w", err)
	}

	if err := page.WaitLoad(); err != nil {
		return fmt.Errorf("等待发现页加载失败: %w", err)
	}

	if _, err := page.Element(`div#app`); err != nil {
		return fmt.Errorf("发现页未检测到 app 容器，可能是被拦截或加载失败: %w", err)
	}

	return nil
}

func (n *NavigateAction) ToProfilePage(ctx context.Context) error {
	// First navigate to explore page
	if err := n.ToExplorePage(ctx); err != nil {
		return err
	}

	// Wait for navigation and potential redirection to settle
	if err := n.page.WaitLoad(); err != nil {
		return fmt.Errorf("等待背景页面加载失败: %w", err)
	}

	// Safer element finding with explicit timeout for the selector
	profileLink, err := n.page.Timeout(5 * time.Second).Element(`div.main-container li.user.side-bar-component a.link-wrapper span.channel`)
	if err != nil {
		return fmt.Errorf("找不到侧边栏『我』的链接，请确认已登录: %w", err)
	}

	if err := profileLink.Click(proto.InputMouseButtonLeft, 1); err != nil {
		return fmt.Errorf("点击个人主页链接失败: %w", err)
	}

	// Wait for navigation to complete
	if err := n.page.WaitLoad(); err != nil {
		return fmt.Errorf("等待新页面加载失败: %w", err)
	}

	return nil
}
