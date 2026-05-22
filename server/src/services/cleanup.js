const fs = require('fs');
const path = require('path');

const CLEANUP_INTERVAL = 10 * 60 * 1000;  // 每 10 分钟
const FILE_TTL = 60 * 60 * 1000;           // 保留 1 小时
const TARGET_EXT = '.mp3';                 // 只清理 TTS 生成的 mp3

/**
 * 启动定期文件清理
 * @param {string} uploadsDir - uploads 目录绝对路径
 */
function startCleanup(uploadsDir) {
  if (!uploadsDir) {
    console.error('[Cleanup] 未指定上传目录，清理任务未启动');
    return;
  }

  console.log('[Cleanup] 文件清理任务已启动，每 10 分钟扫描一次');

  setInterval(() => {
    fs.readdir(uploadsDir, (err, files) => {
      if (err) {
        console.error('[Cleanup] 扫描目录失败:', err.message);
        return;
      }

      const now = Date.now();
      let cleanedCount = 0;

      files.forEach(file => {
        if (path.extname(file).toLowerCase() !== TARGET_EXT) return;

        const filePath = path.join(uploadsDir, file);
        try {
          const stat = fs.statSync(filePath);
          if (now - stat.birthtimeMs > FILE_TTL) {
            fs.unlinkSync(filePath);
            cleanedCount++;
          }
        } catch (e) {
          // 单个文件处理失败不影响其他文件
          console.error('[Cleanup] 清理失败:', file, e.message);
        }
      });

      if (cleanedCount > 0) {
        console.log(`[Cleanup] 已清理 ${cleanedCount} 个过期文件`);
      }
    });
  }, CLEANUP_INTERVAL);
}

module.exports = { startCleanup };
