import React from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { WebView } from 'react-native-webview';

interface YouTubeMinplayerProps {
  videoId: string;
  title?: string;
}

const { width } = Dimensions.get('window');

export function YouTubeMiniplayer({ videoId, title = 'Video' }: YouTubeMinplayerProps) {
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <meta http-equiv="X-UA-Compatible" content="IE=edge">
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        html, body {
          width: 100%;
          height: 100%;
          background: #000;
        }
        .container {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #000;
        }
        .video-wrapper {
          width: 100%;
          max-width: 100%;
          aspect-ratio: 16 / 9;
        }
        iframe {
          width: 100%;
          height: 100%;
          border: none;
          display: block;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="video-wrapper">
          <iframe
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullscreen
            src="https://www.youtube.com/embed/${videoId}?autoplay=0&controls=1&modestbranding=1&rel=0&enablejsapi=1">
          </iframe>
        </div>
      </div>
    </body>
    </html>`;

  return (
    <View style={styles.container}>
      <View style={styles.playerWrapper}>
        <WebView
          source={{ html: htmlContent }}
          style={styles.webview}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          mixedContentMode="always"
          scalesPageToFit={true}
          startInLoadingState={false}
          originWhitelist={['*']}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  playerWrapper: {
    width: width - 32,
    height: 220,
    backgroundColor: '#000',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
  },
  webview: {
    flex: 1,
    backgroundColor: '#000',
  },
});
