package errors

import "errors"

var (
	// ErrNoFeedDetail 找不到笔记详情
	ErrNoFeedDetail = errors.New("no feed detail found")
	
	// ErrNoFeeds 找不到笔记列表
	ErrNoFeeds = errors.New("no feeds found")
)
