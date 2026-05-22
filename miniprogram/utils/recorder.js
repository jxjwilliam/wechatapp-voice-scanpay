/**
 * 录音管理工具
 * 封装 wx.getRecorderManager() 提供简洁的录音接口
 */

class RecorderManager {
  constructor() {
    this._manager = wx.getRecorderManager();
    this._isRecording = false;
    this._onStart = null;
    this._onStop = null;
    this._onError = null;
    this._onPause = null;
    this._onResume = null;
    
    this._setupEvents();
  }

  _setupEvents() {
    this._manager.onStart(() => {
      console.log('[Recorder] 录音开始');
      this._isRecording = true;
      this._onStart && this._onStart();
    });

    this._manager.onPause(() => {
      console.log('[Recorder] 录音暂停');
      this._onPause && this._onPause();
    });

    this._manager.onResume(() => {
      console.log('[Recorder] 录音恢复');
      this._onResume && this._onResume();
    });

    this._manager.onStop((res) => {
      console.log('[Recorder] 录音结束, 时长:', res.duration, 'ms');
      this._isRecording = false;
      this._onStop && this._onStop(res);
    });

    this._manager.onError((err) => {
      console.error('[Recorder] 录音错误:', err);
      this._isRecording = false;
      this._onError && this._onError(err);
    });

    this._manager.onFrameRecorded((res) => {
      // 帧数据回调，可用于实现音量波形
      // res.frameBuffer - ArrayBuffer
      // res.isLastFrame - 是否最后一帧
    });
  }

  /**
   * 开始录音
   * @param {Object} options
   * @param {number} options.duration - 最长录音时长(ms), 默认 60000
   * @param {number} options.sampleRate - 采样率, 默认 16000
    * @param {string} options.format - 音频格式, 默认 'pcm'
   */
  start(options = {}) {
    if (this._isRecording) {
      console.warn('[Recorder] 已经在录音中');
      return;
    }
    
    this._manager.start({
      duration: options.duration || 60000,
      sampleRate: options.sampleRate || 16000,
      numberOfChannels: 1,
      encodeBitRate: 48000,
      format: options.format || 'pcm'
    });
  }

  /**
   * 停止录音
   */
  stop() {
    if (!this._isRecording) {
      console.warn('[Recorder] 当前未在录音');
      return;
    }
    this._manager.stop();
  }

  /**
   * 暂停录音
   */
  pause() {
    this._manager.pause();
  }

  /**
   * 恢复录音
   */
  resume() {
    this._manager.resume();
  }

  /**
   * 事件监听
   */
  onStart(cb) { this._onStart = cb; }
  onStop(cb) { this._onStop = cb; }
  onError(cb) { this._onError = cb; }
  onPause(cb) { this._onPause = cb; }
  onResume(cb) { this._onResume = cb; }

  get isRecording() {
    return this._isRecording;
  }
}

module.exports = RecorderManager;
