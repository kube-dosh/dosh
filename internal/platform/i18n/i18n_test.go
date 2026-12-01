package i18n

import (
	"context"
	"strings"
	"testing"
)

func TestParseAcceptLanguage(t *testing.T) {
	cases := map[string]Locale{
		"":                        English,
		"en-US,en;q=0.9":          English,
		"zh-CN,zh;q=0.9,en;q=0.8": SimplifiedChinese,
		"en;q=0.5,zh-CN;q=0.9":    SimplifiedChinese,
		"fr-FR,de;q=0.8":          English,
		"zh;q=0":                  English,
	}
	for header, want := range cases {
		if got := ParseAcceptLanguage(header); got != want {
			t.Fatalf("ParseAcceptLanguage(%q) = %q, want %q", header, got, want)
		}
	}
}

func TestTranslateExactAndTemplate(t *testing.T) {
	ctx := WithLocale(context.Background(), English)
	if got := T(ctx, "Pod 已进入 Failed 状态"); got != "Pod entered Failed state" {
		t.Fatalf("exact translation = %q", got)
	}
	if got := Translate(English, "Job 正在运行（3 个活动 Pod）"); got != "Job running (3 active Pods)" {
		t.Fatalf("template translation = %q", got)
	}
	if got := Translate(English, "节点当前为 NotReady"); !strings.HasPrefix(got, "Node is currently NotReady") {
		t.Fatalf("fragment translation = %q", got)
	}
	if got := Translate(SimplifiedChinese, "Pod 已进入 Failed 状态"); got != "Pod 已进入 Failed 状态" {
		t.Fatalf("zh-CN should keep Chinese source, got %q", got)
	}
	if got := Translate(SimplifiedChinese, "name must be a valid DNS-1123 label"); got != "名称必须是有效的 DNS-1123 标签" {
		t.Fatalf("English validation translation = %q", got)
	}
	if got := Translate(SimplifiedChinese, "port 70000 must be between 1 and 65535"); got != "端口 70000 必须在 1 到 65535 之间" {
		t.Fatalf("English template translation = %q", got)
	}
	if got := Translate(English, "plain English"); got != "plain English" {
		t.Fatalf("English source changed: %q", got)
	}
}

func TestCatalogIsCompleteAndCompiles(t *testing.T) {
	loadCatalog()
	checkCatalog := func(name string, catalog catalog, mustBeEnglish bool) {
		for source, translated := range catalog.exact {
			if mustBeEnglish && HasHan(translated) {
				t.Fatalf("%s translation still contains Han: %q -> %q", name, source, translated)
			}
			if !mustBeEnglish && !HasHan(translated) {
				t.Fatalf("%s translation does not contain Han: %q -> %q", name, source, translated)
			}
			if hasFormatVerb(source) {
				if _, ok := compileTemplate(source, translated); !ok {
					t.Fatalf("%s format template cannot compile: %q -> %q", name, source, translated)
				}
			}
		}
	}
	checkCatalog("en", enCatalog, true)
	checkCatalog("zh", zhCatalog, false)
}

func TestLocalizeJSONValueSkipsExternalContent(t *testing.T) {
	value := map[string]any{
		"summary":    "Pod 已就绪",
		"message":    "Pod 已就绪",
		"value":      "状态",
		"name":       "状态",
		"details":    map[string]any{"note": "状态"},
		"warnings":   []any{"存储目录需要管理员先在 Helm 仓库管理中登记可信 Chart 仓库。"},
		"conditions": []any{map[string]any{"message": "节点未就绪"}},
	}
	localized, ok := LocalizeJSONValue(English, "/api/v1/diagnostics/pod", value)
	if !ok {
		t.Fatal("expected localization")
	}
	tree := localized.(map[string]any)
	if tree["summary"] != "Pod ready" {
		t.Fatalf("summary = %q", tree["summary"])
	}
	if tree["value"] != "状态" || tree["name"] != "状态" {
		t.Fatalf("user values must be untouched: %#v", tree)
	}
	details := tree["details"].(map[string]any)
	if details["note"] != "状态" {
		t.Fatalf("details must be untouched: %#v", details)
	}
	_ = details
	if tree["conditions"].([]any)[0].(map[string]any)["message"] != "节点未就绪" {
		t.Fatalf("conditions must be untouched: %#v", tree["conditions"])
	}
}

func TestLocalizeJSONValueChineseValidationCopy(t *testing.T) {
	value := map[string]any{"message": "name must be a valid DNS-1123 label", "value": "name must be a valid DNS-1123 label"}
	localized, ok := LocalizeJSONValue(SimplifiedChinese, "/api/v1/namespaces", value)
	if !ok {
		t.Fatal("expected localization")
	}
	tree := localized.(map[string]any)
	if tree["message"] != "名称必须是有效的 DNS-1123 标签" {
		t.Fatalf("message = %q", tree["message"])
	}
	if tree["value"] != "name must be a valid DNS-1123 label" {
		t.Fatalf("value must be untouched: %#v", tree)
	}
}

func TestLocalizeJSONValueChineseWarnings(t *testing.T) {
	value := map[string]any{
		"warnings": []any{
			"Kubernetes version is unavailable",
			"node data is unavailable",
			"Kubernetes Service IP is unavailable",
			"cluster DNS Service IP is unavailable",
		},
	}
	localized, ok := LocalizeJSONValue(SimplifiedChinese, "/api/v1/overview", value)
	if !ok {
		t.Fatal("expected localization")
	}
	warnings := localized.(map[string]any)["warnings"].([]any)
	for index, warning := range warnings {
		if !HasHan(warning.(string)) {
			t.Fatalf("warning %d was not translated: %q", index, warning)
		}
	}
}

func TestLocalizeJSONValueChineseCriticalMessages(t *testing.T) {
	messages := []string{
		"page must be a positive integer",
		"unsupported sort field",
		"dependency unavailable",
		"port-forward stopped before becoming ready",
		"OIDC nonce mismatch",
		"Helm repository cache directory is not configured",
	}
	for _, message := range messages {
		localized, ok := LocalizeJSONValue(SimplifiedChinese, "/api/v1/test", map[string]any{"message": message})
		if !ok {
			t.Fatalf("expected localization for %q", message)
		}
		if got := localized.(map[string]any)["message"]; !HasHan(got.(string)) {
			t.Fatalf("message was not translated: %q -> %q", message, got)
		}
	}
}

func TestLocalizeJSONValueSkipsEventMessages(t *testing.T) {
	value := map[string]any{"message": "节点未就绪", "reason": "节点未就绪"}
	localized, ok := LocalizeJSONValue(English, "/api/v1/namespaces/default/events", value)
	if !ok {
		t.Fatal("expected walk to run")
	}
	tree := localized.(map[string]any)
	if tree["message"] != "节点未就绪" || tree["reason"] != "节点未就绪" {
		t.Fatalf("event messages must not be translated: %#v", tree)
	}
}
func TestComposedTranslations(t *testing.T) {
	cases := map[string]string{
		"Pod 处于 Running 状态":                      "Pod is in Running state",
		"节点当前为 NotReady":                         "Node is currently NotReady",
		"当前状态为 Running":                          "Current status is Running",
		"镜像仓返回 HTTP 401，请检查 Registry 服务状态。":      "The registry returned HTTP 401; check the Registry service status.",
		"无法读取命名空间 prod 的 Helm Release：forbidden": "Unable to read Helm Releases in namespace prod: forbidden",
	}
	for source, want := range cases {
		if got := Translate(English, source); got != want {
			t.Errorf("Translate(%q) = %q, want %q", source, got, want)
		}
	}
}

func TestLocalizeJSONValueTranslatesFieldErrorMessages(t *testing.T) {
	value := map[string]any{
		"code":        "validation_failed",
		"message":     "name must be a valid DNS-1123 subdomain",
		"fieldErrors": map[string]any{"name": "name must be a valid DNS-1123 subdomain"},
	}
	localized, ok := LocalizeJSONValue(SimplifiedChinese, "/api/v1/namespaces", value)
	if !ok {
		t.Fatal("expected localization")
	}
	tree := localized.(map[string]any)
	fieldErrors := tree["fieldErrors"].(map[string]any)
	if fieldErrors["name"] != "名称必须是有效的 DNS-1123 子域名" {
		t.Fatalf("field error = %q", fieldErrors["name"])
	}
}
