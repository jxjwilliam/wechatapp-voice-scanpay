/**
 * 音频播放工具
 * 封装 wx.createInnerAudioContext() 提供简洁的播放接口
 */

class AudioPlayer {
  constructor() {
    this._ctx = wx.createInnerAudioContext();
    this._isPlaying = false;
    this._onPlay = null;
    this._onEnded = null;
    this._onError = null;
    this._currentUrl = '';

    this._setupEvents();
  }

  _setupEvents() {
    this._ctx.onPlay(() => {
      console.log('[Audio] 开始播放');
      this._isPlaying = true;
      this._onPlay && this._onPlay();
    });

    this._ctx.onEnded(() => {
      console.log('[Audio] 播放结束');
      this._isPlaying = false;
      this._onEnded && this._onEnded();
    });

    this._ctx.onStop(() => {
      console.log('[Audio] 播放停止');
      this._isPlaying = false;
    });

    this._ctx.onError((err) => {
      console.error('[Audio] 播放错误:', err);
      this._isPlaying = false;
      this._onError && this._onError(err);
    });
  }

  /**
   * 播放音频
   * @param {string} url - 音频地址（支持本地临时路径和网络URL）
   * @param {boolean} autoplay - 是否自动播放
   */
  play(url, autoplay = true) {
    if (this._isPlaying && this._currentUrl === url) {
      // 如果是同一音频且正在播放，从头重播
      this._ctx.seek(0);
      this._ctx.play();
      return;
    }

    this._currentUrl = url;
    this._ctx.src = url;
    this._ctx.autoplay = autoplay;
    
    if (autoplay) {
      // autoplay 设置为 true 后 set src 会自动播放
    } else {
      this._ctx.play();
    }
  }

  /**
   * 暂停播放
   */
  pause() {
    this._ctx.pause();
    this._isPlaying = false;
  }

  /**
   * 停止播放
   */
  stop() {
    this._ctx.stop();
    this._isPlaying = false;
  }

  /**
   * 跳转到指定位置
   * @param {number} position - 秒
   */
  seek(position) {
    this._ctx.seek(position);
  }

  /**
   * 事件监听
   */
  onPlay(cb) { this._onPlay = cb; }
  onEnded(cb) { this._onEnded = cb; }
  onError(cb) { this._onError = cb; }

  get isPlaying() {
    return this._isPlaying;
  }

  get currentUrl() {
    return this._currentUrl;
  }

  /**
   * 销毁播放器
   */
  destroy() {
    this._ctx.destroy();
    this._isPlaying = false;
  }
}

module.exports = AudioPlayer;
