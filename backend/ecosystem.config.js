module.exports = {
  apps: [{
    name: 'skillhub-backend',
    script: 'src/app.js',
    cwd: __dirname,
    env: {
      NODE_ENV: 'production'
    }
  }]
};
