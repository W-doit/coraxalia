const { createProxyMiddleware } = require("http-proxy-middleware");

module.exports = function setupProxy(app) {
  app.use(
    "/drive-score",
    createProxyMiddleware({
      target: "https://drive.usercontent.google.com",
      changeOrigin: true,
      pathRewrite: { "^/drive-score": "/download" },
    })
  );
};
