const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Improve symbolication and error handling
config.symbolicator = {
    ...config.symbolicator,
    customizeFrame: (frame) => {
        // Filter out InternalBytecode.js errors
        if (frame.file && frame.file.includes('InternalBytecode.js')) {
            return null;
        }
        return frame;
    },
};

module.exports = config;
