package i18n

import (
	"bytes"
	"encoding/json"
	"strings"
)

// skippedKeys carry user data, Kubernetes-authored copy, or machine values.
// They are never translated even when they happen to contain Han characters.
var skippedKeys = map[string]bool{
	"value": true, "values": true, "data": true, "stringdata": true, "binarydata": true,
	"name": true, "namespace": true, "uid": true, "resourceversion": true,
	"apiversion": true, "kind": true, "id": true, "code": true,
	"path": true, "url": true, "command": true, "args": true,
	"labels": true, "annotations": true, "selector": true, "matchlabels": true,
	"matchexpressions": true, "image": true, "images": true, "container": true,
	"containers": true, "node": true, "nodename": true, "podname": true,
	"servicename": true, "secretname": true, "secret": true, "token": true,
	"username": true, "password": true, "email": true, "key": true,
	"raw": true, "yaml": true, "manifest": true, "json": true, "spec": true,
	"metadata": true, "conditions": true, "notes": true, "details": true,
	"payload": true, "output": true, "content": true, "body": true,
	"log": true, "logs": true, "source": true, "repository": true,
	"digest": true, "tag": true, "version": true, "createdat": true,
	"updatedat": true, "generation": true, "hash": true, "checksum": true,
	"type": true, "status": true, "phase": true, "action": true,
	"resource": true, "group": true, "field": true,
}

// LocalizeJSONValue translates Dosh-authored strings inside a response value.
// It returns the original value when the locale is unsupported; English
// responses without non-ASCII bytes are returned as-is. Keys carrying
// Kubernetes or user-authored content are skipped so external messages are
// never rewritten.
func LocalizeJSONValue(locale Locale, path string, value any) (any, bool) {
	if value == nil || (locale != English && locale != SimplifiedChinese) {
		return value, false
	}
	raw, err := json.Marshal(value)
	if err != nil {
		return value, false
	}
	if locale == English && !hasNonASCII(raw) {
		return value, false
	}
	var tree any
	decoder := json.NewDecoder(bytes.NewReader(raw))
	decoder.UseNumber()
	if err := decoder.Decode(&tree); err != nil {
		return value, false
	}
	localized := localizeNode(locale, tree, "", path, false)
	return localized, true
}

func hasNonASCII(raw []byte) bool {
	for _, b := range raw {
		if b >= 0x80 {
			return true
		}
	}
	return false
}

func localizeNode(locale Locale, node any, currentKey, path string, force bool) any {
	switch typed := node.(type) {
	case map[string]any:
		for key, child := range typed {
			if !force && shouldSkipKey(key, path) {
				continue
			}
			childForce := force || isMessageMapKey(key)
			typed[key] = localizeNode(locale, child, key, path, childForce)
		}
		return typed
	case []any:
		for index, child := range typed {
			typed[index] = localizeNode(locale, child, currentKey, path, force)
		}
		return typed
	case string:
		if typed == "" || (!force && shouldSkipKey(currentKey, path)) {
			return typed
		}
		return Translate(locale, typed)
	default:
		return node
	}
}

// isMessageMapKey marks objects whose keys are field names rather than data
// fields, so their values must still be localized.
func isMessageMapKey(key string) bool {
	switch strings.ToLower(key) {
	case "fielderrors", "errors", "messages":
		return true
	default:
		return false
	}
}

func shouldSkipKey(key, path string) bool {
	lower := strings.ToLower(key)
	if skippedKeys[lower] {
		return true
	}
	lowerPath := strings.ToLower(path)
	switch lower {
	case "description":
		// Helm charts, CRDs and resources carry upstream descriptions that must
		// not be rewritten. Storage catalog and diagnosis recommendations are
		// Dosh-authored and should be localized.
		return !strings.Contains(lowerPath, "/storage") && !strings.Contains(lowerPath, "/diagnos")
	case "message", "reason":
		// Event and audit payloads include Kubernetes-authored messages.
		return strings.Contains(lowerPath, "/events")
	}
	return false
}

// LocalizeStrings walks arbitrary decoded JSON and localizes only Dosh copy.
// It is exposed for tests and non-standard transport adapters.
func LocalizeStrings(locale Locale, path string, node any) any {
	if locale != English && locale != SimplifiedChinese {
		return node
	}
	return localizeNode(locale, node, "", path, false)
}
