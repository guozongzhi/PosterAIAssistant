package main

import (
	"encoding/json"
	"net/http"

	"github.com/sirupsen/logrus"
)

// AppServer 应用服务器，封装业务服务与 MCP 服务
type AppServer struct {
	xiaohongshuService *XiaohongshuService
}

// NewAppServer 创建 AppServer 实例
func NewAppServer(service *XiaohongshuService) *AppServer {
	return &AppServer{
		xiaohongshuService: service,
	}
}

// Start 启动 MCP 服务与 REST API 服务
func (s *AppServer) Start(port string) error {
	logrus.Infof("正在启动应用服务器，准备开启监听: %s", port)

	// 1. 初始化标准 MCP Server (Stdio，可选)
	_ = InitMCPServer(s)

	// 2. 创建 REST API 路由
	mux := http.NewServeMux()

	// 灵感发现列表
	mux.HandleFunc("/api/v1/feeds/list", s.wrapHandler(s.handleRESTListFeeds))
	// 笔记详情
	mux.HandleFunc("/api/v1/feeds/detail", s.wrapHandler(s.handleRESTGetFeedDetail))
	// 搜索内容
	mux.HandleFunc("/api/v1/feeds/search", s.wrapHandler(s.handleRESTSearchFeeds))
	// 发布图文
	mux.HandleFunc("/api/v1/publish", s.wrapHandler(s.handleRESTPublishContent))
	// 发布视频
	mux.HandleFunc("/api/v1/publish_video", s.wrapHandler(s.handleRESTPublishVideo))
	// 登录状态
	mux.HandleFunc("/api/v1/login/status", s.wrapHandler(s.handleRESTCheckLoginStatus))
	// 扫码登录二维码
	mux.HandleFunc("/api/v1/login/qrcode", s.wrapHandler(s.handleRESTGetLoginQrcode))
	// 个人资料
	mux.HandleFunc("/api/v1/user/me", s.wrapHandler(s.handleRESTGetMyProfile))
	// 导入 Cookie
	mux.HandleFunc("/api/v1/login/cookies", s.wrapHandler(s.handleRESTImportCookies))
	// 退出登录
	mux.HandleFunc("/api/v1/user/logout", s.wrapHandler(s.handleRESTLogout))
	// 同步资料
	mux.HandleFunc("/api/v1/user/sync", s.wrapHandler(s.handleRESTSync))

	// 3. 启动 HTTP 监听
	logrus.Infof("REST API 准备就绪，正在监听端口: %s", port)
	return http.ListenAndServe(port, s.corsMiddleware(mux))
}

// RESTResponse 统一响应格式
type RESTResponse struct {
	Code    int         `json:"code"`
	Data    interface{} `json:"data,omitempty"`
	Message string      `json:"message"`
}

// wrapHandler 包装函数，处理 Error
func (s *AppServer) wrapHandler(handler func(r *http.Request) (interface{}, error)) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		data, err := handler(r)
		if err != nil {
			logrus.Errorf("API Error [%s]: %v", r.URL.Path, err)
			s.jsonResponse(w, 500, nil, err.Error())
			return
		}
		s.jsonResponse(w, 200, data, "success")
	}
}

func (s *AppServer) jsonResponse(w http.ResponseWriter, code int, data interface{}, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK) // 业务 Code 在 Body 携带
	_ = json.NewEncoder(w).Encode(RESTResponse{
		Code:    code,
		Data:    data,
		Message: msg,
	})
}

func (s *AppServer) corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}
		next.ServeHTTP(w, r)
	})
}

// ---- REST Handlers 桥接逻辑 ----

func (s *AppServer) handleRESTListFeeds(r *http.Request) (interface{}, error) {
	category := r.URL.Query().Get("category")
	return s.xiaohongshuService.ListFeeds(r.Context(), category)
}

func (s *AppServer) handleRESTGetFeedDetail(r *http.Request) (interface{}, error) {
	var body struct {
		FeedID          string `json:"feed_id"`
		XsecToken       string `json:"xsec_token"`
		LoadAllComments bool   `json:"load_all_comments"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		return nil, err
	}
	return s.xiaohongshuService.GetFeedDetail(r.Context(), body.FeedID, body.XsecToken, body.LoadAllComments)
}

func (s *AppServer) handleRESTSearchFeeds(r *http.Request) (interface{}, error) {
	var body struct {
		Keyword string `json:"keyword"`
		// 暂简化 filters 处理
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		return nil, err
	}
	return s.xiaohongshuService.SearchFeeds(r.Context(), body.Keyword)
}

func (s *AppServer) handleRESTPublishContent(r *http.Request) (interface{}, error) {
	var req PublishRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		return nil, err
	}
	return s.xiaohongshuService.PublishContent(r.Context(), &req)
}

func (s *AppServer) handleRESTPublishVideo(r *http.Request) (interface{}, error) {
	var req PublishVideoRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		return nil, err
	}
	return s.xiaohongshuService.PublishVideo(r.Context(), &req)
}

func (s *AppServer) handleRESTCheckLoginStatus(r *http.Request) (interface{}, error) {
	return s.xiaohongshuService.CheckLoginStatus(r.Context())
}

func (s *AppServer) handleRESTGetLoginQrcode(r *http.Request) (interface{}, error) {
	return s.xiaohongshuService.GetLoginQrcode(r.Context())
}

func (s *AppServer) handleRESTGetMyProfile(r *http.Request) (interface{}, error) {
	return s.xiaohongshuService.GetMyProfile(r.Context())
}

func (s *AppServer) handleRESTLogout(r *http.Request) (interface{}, error) {
	return nil, s.xiaohongshuService.Logout(r.Context())
}

func (s *AppServer) handleRESTSync(r *http.Request) (interface{}, error) {
	return s.xiaohongshuService.GetMyProfile(r.Context())
}

func (s *AppServer) handleRESTImportCookies(r *http.Request) (interface{}, error) {
	var body struct {
		CookieString string `json:"cookie_string"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		return nil, err
	}
	return nil, s.xiaohongshuService.ImportCookiesFromString(body.CookieString)
}
