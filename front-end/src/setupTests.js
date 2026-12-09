// React's built-in test utilities are sufficient for the auth boundary tests.
global.IS_REACT_ACT_ENVIRONMENT = true;
// jsdom does not expose Node's encoders, which React Router uses internally.
const { TextEncoder, TextDecoder } = require('node:util');
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;
