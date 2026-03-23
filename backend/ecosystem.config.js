
module.exports = {
  apps: [{
    name: "skillhub-backend",
    script: "src/app.js",
    cwd: ".",
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: "512M",
    env: {
      NODE_ENV: "production"
    },
    error_file: "../logs/skillhub-backend.log",
    out_file: "../logs/skillhub-backend.log"
  }]
};
