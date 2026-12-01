package httpx

import (
	"bufio"
	"context"
	"io"
	"net"
	"net/http"
)

// contextWriter keeps the request context reachable from helpers such as JSON
// that only receive an http.ResponseWriter.
type contextWriter struct {
	http.ResponseWriter
	ctx context.Context
}

func (w *contextWriter) Context() context.Context { return w.ctx }

func (w *contextWriter) Unwrap() http.ResponseWriter { return w.ResponseWriter }

func (w *contextWriter) Flush() {
	if flusher, ok := w.ResponseWriter.(http.Flusher); ok {
		flusher.Flush()
	}
}

func (w *contextWriter) Hijack() (net.Conn, *bufio.ReadWriter, error) {
	if hijacker, ok := w.ResponseWriter.(http.Hijacker); ok {
		return hijacker.Hijack()
	}
	return nil, nil, http.ErrNotSupported
}

func (w *contextWriter) Push(target string, options *http.PushOptions) error {
	if pusher, ok := w.ResponseWriter.(http.Pusher); ok {
		return pusher.Push(target, options)
	}
	return http.ErrNotSupported
}

func (w *contextWriter) ReadFrom(reader io.Reader) (int64, error) {
	if readerFrom, ok := w.ResponseWriter.(io.ReaderFrom); ok {
		return readerFrom.ReadFrom(reader)
	}
	return io.Copy(w.ResponseWriter, reader)
}

// WithRequestContext makes the request context available to response helpers.
// It must be registered as the innermost middleware so handlers receive the
// wrapped writer instead of a compression or logging wrapper.
func WithRequestContext(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		next.ServeHTTP(&contextWriter{ResponseWriter: w, ctx: r.Context()}, r)
	})
}

// ContextFromWriter returns the context attached by WithRequestContext.
func ContextFromWriter(w http.ResponseWriter) context.Context {
	if aware, ok := w.(interface{ Context() context.Context }); ok {
		return aware.Context()
	}
	return context.Background()
}
