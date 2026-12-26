package export_lodatium_plugin_metadata

import "wit_component/lodatium_plugin_metadata"

func GetMetadata() lodatium_plugin_metadata.PluginMetadata {
	return lodatium_plugin_metadata.PluginMetadata{
		Name: "hello-go", Version: "0.1.0", Authors: []string{"Lodatium"}, Description: "Go example",
	}
}
