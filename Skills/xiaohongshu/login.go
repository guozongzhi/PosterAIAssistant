package xiaohongshu

import (
	"context"
	"encoding/base64"
	"fmt"
	"os"
	"strings"
	"time"

	"github.com/go-rod/rod"
	"github.com/pkg/errors"
	"github.com/sirupsen/logrus"
)

type LoginAction struct {
	page *rod.Page
}

func NewLogin(page *rod.Page) *LoginAction {
	return &LoginAction{page: page}
}

func (a *LoginAction) CheckLoginStatus(ctx context.Context) (bool, error) {
	pp := a.page.Context(ctx)
	pp.MustNavigate("https://www.xiaohongshu.com/explore").MustWaitLoad()

	time.Sleep(500 * time.Millisecond)

	exists, _, err := pp.Has(`.main-container .user .link-wrapper .channel`)
	if err != nil {
		return false, errors.Wrap(err, "check login status failed")
	}

	if !exists {
		return false, nil
	}

	return true, nil
}

func (a *LoginAction) Login(ctx context.Context) error {
	pp := a.page.Context(ctx)

	pp.MustNavigate("https://www.xiaohongshu.com/explore").MustWaitLoad()
	time.Sleep(2 * time.Second)

	if exists, _, _ := pp.Has(".main-container .user .link-wrapper .channel"); exists {
		return nil
	}

	pp.MustElement(".main-container .user .link-wrapper .channel")
	return nil
}

func (a *LoginAction) FetchQrcodeImage(ctx context.Context) (string, bool, error) {
	pp := a.page.Context(ctx)

	// 1. 快速检查：是否已登录（5s 快速超时）
	logrus.Info("FetchQrcodeImage: 快速检查是否已登录...")
	if err := pp.Timeout(8 * time.Second).Navigate("https://www.xiaohongshu.com/explore"); err == nil {
		if exists, _, _ := pp.Timeout(3 * time.Second).Has(".main-container .user .link-wrapper .channel"); exists {
			logrus.Info("FetchQrcodeImage: 已登录，直接返回")
			return "", true, nil
		}
	}

	// 2. 导航到创作者中心登录页（更稳定，专用登录界面）
	logrus.Info("FetchQrcodeImage: 导航到 creator 登录页...")
	if err := pp.Timeout(15 * time.Second).Navigate("https://creator.xiaohongshu.com/login"); err != nil {
		return "", false, errors.Wrap(err, "navigate to creator login failed")
	}
	pp.MustWaitLoad()
	time.Sleep(2 * time.Second)

	// 3. 用 JS 找到并点击「切换到扫码」的按钮
	//    Creator 登录页默认显示短信登录，右上角有一个二维码图标
	logrus.Info("FetchQrcodeImage: 使用 JS 查找并点击 QR 切换图标...")
	switchResult, err := pp.Eval(`() => {
		// 方案1: 找包含 qrcode/scan 字样的按钮或图标
		const keywords = ['qrcode', 'scan', 'qr-code', 'switch', 'qr_', '/qr'];
		for (const kw of keywords) {
			const el = document.querySelector('[class*="' + kw + '"], [src*="' + kw + '"], [data-type="' + kw + '"]');
			if (el) { el.click(); return 'clicked:' + el.className + ' ' + el.tagName; }
		}
		// 方案2: 找登录卡片右上角的小图标（通常是 img 或 span）
		const card = document.querySelector('.login-card, .login-wrapper, .login-panel, .login-form, form');
		if (card) {
			const icons = card.querySelectorAll('img, .icon, svg, span[class*="icon"]');
			if (icons.length > 0) {
				icons[icons.length - 1].click();
				return 'clicked-last-icon:' + icons[icons.length - 1].className;
			}
		}
		// 方案3: 列出所有可点击的元素类名供调试
		const clickable = Array.from(document.querySelectorAll('img, button, [role="button"], .icon')).map(e => e.className + '|' + e.tagName).join('; ');
		return 'no-switch-found; clickable=' + clickable.substring(0, 500);
	}`)
	if err == nil && switchResult != nil {
		logrus.Infof("FetchQrcodeImage: JS 切换结果: %v", switchResult.Value)
	}

	// 等待切换动画完成
	time.Sleep(2 * time.Second)

	// 4. 保存截图（用于调试）
	s, _ := pp.Screenshot(false, nil)
	if len(s) > 0 {
		_ = os.WriteFile("/app/images/debug_after_switch.png", s, 0644)
	}

	// 5. 用 JS 提取 QR 码图片（img 元素的 src）
	logrus.Info("FetchQrcodeImage: 使用 JS 提取 QR 图片 src...")
	imgResult, err := pp.Eval(`() => {
		// 尝试找 QR 图片元素
		const selectors = [
			'img[src*="qrcode"]', 'img[src*="qr"]', 'img[src*="code"]',
			'.qrcode img', '.qrcode-img', '[class*="qrcode"] img',
			'.code-img', '[class*="code"] img',
		];
		for (const sel of selectors) {
			const el = document.querySelector(sel);
			if (el && el.src && el.src.length > 50) return el.src;
		}
		// 找所有 img 元素，返回看起来像 QR 码 URL 的
		const imgs = document.querySelectorAll('img');
		for (const img of imgs) {
			if (img.src && (img.src.includes('qr') || img.src.includes('code') || img.src.startsWith('data'))) {
				return img.src;
			}
		}
		// 返回所有 img src 供调试
		return 'all-imgs:' + Array.from(document.querySelectorAll('img')).map(e => e.src).join('|').substring(0, 1000);
	}`)
	if err == nil && imgResult != nil {
		val := imgResult.Value.String()
		logrus.Infof("FetchQrcodeImage: JS img 结果（前100字）: %s", func() string {
			if len(val) > 100 {
				return val[:100]
			}
			return val
		}())
		if len(val) > 50 && !strings.Contains(val, "all-imgs") && !strings.Contains(val, "no-") {
			return val, false, nil
		}
		logrus.Warnf("FetchQrcodeImage: JS 未找到明确的 QR src，完整结果: %s", func() string {
			if len(val) > 500 {
				return val[:500]
			}
			return val
		}())
	}

	// 6. 最终回退：截取整页并以 base64 返回（让前端展示全页供用户扫描）
	logrus.Warn("FetchQrcodeImage: 所有 QR 提取方法失败，返回全页截图...")
	finalScreenshot, _ := pp.Screenshot(false, nil)
	if len(finalScreenshot) > 0 {
		encoded := "data:image/png;base64," + base64.StdEncoding.EncodeToString(finalScreenshot)
		return encoded, false, nil
	}

	return "", false, fmt.Errorf("all QR extraction methods failed")
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}

func (a *LoginAction) WaitForLogin(ctx context.Context) bool {
	pp := a.page.Context(ctx)
	ticker := time.NewTicker(500 * time.Millisecond)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return false
		case <-ticker.C:
			el, err := pp.Element(".main-container .user .link-wrapper .channel")
			if err == nil && el != nil {
				return true
			}
		}
	}
}
