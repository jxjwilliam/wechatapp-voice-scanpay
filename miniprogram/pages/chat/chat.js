const app = getApp();
const RecorderManager = require('../../utils/recorder');
const AudioPlayer = require('../../utils/audio');
const { uploadFile, request } = require('../../utils/api');

Page({
  data: {
    messages: [],           // 对话历史
    isRecording: false,     // 是否正在录音
    isThinking: false,      // AI 思考中
    thinkingText: '',       // 思考阶段提示文字
    recordingTime: 0,       // 录音计时
    recordingTimer: null,   // 计时器
    showTextInput: false,   // 是否显示文字输入
    inputText: '',          // 文字输入内容
    scrollToId: ''          // 滚动锚点
  },

  onLoad() {
    this.recorder = new RecorderManager();
    this.player = new AudioPlayer();
    this._initRecorder();
    this._initPlayer();
  },

  onUnload() {
    // 清理
    if (this.data.recordingTimer) {
      clearInterval(this.data.recordingTimer);
    }
    this.player.destroy();
  },

  // ========== 录音相关 ==========

  _initRecorder() {
    this.recorder.onStart(() => {
      this.setData({ isRecording: true, recordingTime: 0 });
      // 开始计时
      const timer = setInterval(() => {
        this.setData({ recordingTime: this.data.recordingTime + 1 });
      }, 1000);
      this.setData({ recordingTimer: timer });
    });

    this.recorder.onStop(async (res) => {
      // 停止计时
      if (this.data.recordingTimer) {
        clearInterval(this.data.recordingTimer);
        this.setData({ recordingTimer: null });
      }
      this.setData({ isRecording: false });

      // 录音太短
      if (res.duration < 800) {
        wx.showToast({ title: '录音时间太短', icon: 'none' });
        return;
      }

      // 处理语音消息
      await this._handleVoice(res.tempFilePath);
    });

    this.recorder.onError((err) => {
      this.setData({ isRecording: false });
      wx.showToast({ title: '录音失败，请重试', icon: 'none' });
    });
  },

  // 开始录音（长按触发）
  onRecordStart() {
    // 防止重复触发和 AI 思考中时录音
    if (this.data.isRecording || this.data.isThinking) return;

    // 检查麦克风权限
    wx.authorize({
      scope: 'scope.record',
      success: () => {
        this.recorder.start({ duration: 60000, format: 'pcm' });
      },
      fail: () => {
        wx.showModal({
          title: '需要麦克风权限',
          content: '请允许使用麦克风进行语音对话',
          confirmText: '去设置',
          success: (res) => {
            if (res.confirm) {
              wx.openSetting();
            }
          }
        });
      }
    });
  },

  // 停止录音（松手触发）
  onRecordStop() {
    if (this.recorder.isRecording) {
      this.recorder.stop();
    }
  },

  // ========== 音频播放 ==========

  _initPlayer() {
    this.player.onEnded(() => {
      // 播放结束 - 可用于更新 UI 状态
    });

    this.player.onError((err) => {
      wx.showToast({ title: '播放失败', icon: 'none' });
    });
  },

  // 点击 AI 消息气泡重新播放音频
  replayAudio(e) {
    const { audiourl } = e.currentTarget.dataset;
    if (audiourl) {
      const fullUrl = app.globalData.serverUrl + audiourl;
      this.player.play(fullUrl);
    }
  },

  // ========== 消息处理 ==========

  async _handleVoice(tempFilePath) {
    // 添加用户语音消息占位
    const userMsg = {
      id: Date.now(),
      type: 'user',
      content: '🎤 语音消息',
      isVoice: true,
      rawContent: ''
    };
    this._addMessage(userMsg);

    // 显示 AI 思考中（多阶段提示）
    const stages = ['正在识别语音...', 'AI 思考中...', '生成语音回复...'];
    this.setData({ isThinking: true, thinkingText: stages[0] });
    let stageIdx = 0;
    const stageTimer = setInterval(() => {
      stageIdx++;
      if (stageIdx < stages.length) {
        this.setData({ thinkingText: stages[stageIdx] });
      } else {
        clearInterval(stageTimer);
      }
    }, 2000);
    this._scrollToBottom();

    try {
      // 上传音频到后端
      const result = await uploadFile('/api/chat/voice', tempFilePath);

      if (result.success) {
        const { userText, text, audioUrl, sessionId } = result.data;

        // 保存会话 ID（支持多轮对话）
        if (sessionId) {
          app.setSessionId(sessionId);
        }

        // 更新用户消息的文字识别结果
        this._updateMessage(userMsg.id, {
          content: userText || '🎤 语音消息',
          rawContent: userText
        });

        // 添加 AI 回复
        const aiMsg = {
          id: Date.now() + 1,
          type: 'ai',
          content: text,
          audioUrl: audioUrl,
          isVoice: true
        };
        this._addMessage(aiMsg);

        // 自动播放 AI 回复
        if (audioUrl) {
          const fullUrl = app.globalData.serverUrl + audioUrl;
          this.player.play(fullUrl);
        }
      } else {
        wx.showToast({ title: result.message || '识别失败', icon: 'none' });
      }
    } catch (err) {
      console.error('[Chat] 处理失败:', err);
      wx.showToast({ title: '网络错误，请重试', icon: 'none' });
    } finally {
      clearInterval(stageTimer);
      this.setData({ isThinking: false });
      this._scrollToBottom();
    }
  },

  // ========== 文字输入（备用） ==========

  toggleTextInput() {
    this.setData({ showTextInput: !this.data.showTextInput });
  },

  onTextInput(e) {
    this.setData({ inputText: e.detail.value });
  },

  async sendText() {
    const text = (this.data.inputText || '').trim();
    if (!text) return;

    // 添加用户消息
    const userMsg = {
      id: Date.now(),
      type: 'user',
      content: text,
      isVoice: false
    };
    this._addMessage(userMsg);
    this.setData({ inputText: '', isThinking: true });
    this._scrollToBottom();

    try {
      const result = await request('/api/chat/text', {
        method: 'POST',
        data: { message: text }
      });

      if (result.success) {
        const { text, sessionId } = result.data;

        // 保存会话 ID（支持多轮对话）
        if (sessionId) {
          app.setSessionId(sessionId);
        }

        const aiMsg = {
          id: Date.now() + 1,
          type: 'ai',
          content: text,
          isVoice: false
        };
        this._addMessage(aiMsg);
      }
    } catch (err) {
      wx.showToast({ title: '发送失败', icon: 'none' });
    } finally {
      this.setData({ isThinking: false });
      this._scrollToBottom();
    }
  },

  // ========== 辅助方法 ==========

  _addMessage(msg) {
    const messages = [...this.data.messages, msg];
    this.setData({ messages });
  },

  _updateMessage(id, updates) {
    const messages = this.data.messages.map(m =>
      m.id === id ? { ...m, ...updates } : m
    );
    this.setData({ messages });
  },

  _scrollToBottom() {
    // 先清空再设值，强制 scroll-into-view 重新触发
    this.setData({ scrollToId: '' });
    setTimeout(() => {
      this.setData({ scrollToId: 'msg-bottom' });
    }, 50);
  }
});
