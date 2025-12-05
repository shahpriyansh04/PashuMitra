module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ["babel-preset-expo",
        "react-native-reanimated/plugin",
        { jsxImportSource: "nativewind" }],
              'react-native-worklets/plugin',

      "nativewind/babel",
    ],
  };
};