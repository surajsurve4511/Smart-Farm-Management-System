'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Video, VideoOff, Mic, MicOff, Phone, PhoneOff, Camera, Bot, Loader2, Sparkles, AlertCircle } from 'lucide-react'

export default function AIVideoPage() {
  const [isCallActive, setIsCallActive] = useState(false)
  const [isVideoOn, setIsVideoOn] = useState(true)
  const [isMicOn, setIsMicOn] = useState(true)
  const [isConnecting, setIsConnecting] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [aiTranscript, setAiTranscript] = useState<string[]>([])
  const [stream, setStream] = useState<MediaStream | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const captureAndAnalyze = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || isAnalyzing) return

    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    ctx.drawImage(video, 0, 0)

    const base64 = canvas.toDataURL('image/jpeg', 0.7).split(',')[1]
    if (!base64) return

    setIsAnalyzing(true)
    try {
      const res = await fetch('/api/analyze-frame', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64 }),
      })
      const data = await res.json()
      if (data.analysis) {
        setAiTranscript(prev => [...prev, data.analysis])
      }
    } catch {
      // Silently fail on analysis errors
    } finally {
      setIsAnalyzing(false)
    }
  }, [isAnalyzing])

  const startCall = async () => {
    setIsConnecting(true)
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      })
      setStream(mediaStream)
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
      }
      setIsCallActive(true)
      setAiTranscript([
        'Gemini Vision AI connected. Show me your crop and I will analyze it in real-time.',
        'Point your camera at any affected leaves, soil, or crops for instant diagnosis.',
        'Frame capture happens every 5 seconds for AI analysis.',
      ])

      // Start frame capture every 5 seconds
      intervalRef.current = setInterval(() => {
        captureAndAnalyze()
      }, 5000)
    } catch {
      setAiTranscript(['Camera access denied. Please allow camera permissions to use Video Diagnosis.'])
    } finally {
      setIsConnecting(false)
    }
  }

  const endCall = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      setStream(null)
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    setIsCallActive(false)
  }

  const toggleVideo = () => {
    if (stream) {
      stream.getVideoTracks().forEach((track) => { track.enabled = !track.enabled })
      setIsVideoOn(!isVideoOn)
    }
  }

  const toggleMic = () => {
    if (stream) {
      stream.getAudioTracks().forEach((track) => { track.enabled = !track.enabled })
      setIsMicOn(!isMicOn)
    }
  }

  const captureManually = () => {
    captureAndAnalyze()
  }

  useEffect(() => {
    return () => {
      if (stream) stream.getTracks().forEach((track) => track.stop())
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [stream])

  return (
    <div className="space-y-8 animate-fade-in-up">
      <header>
        <p className="eyebrow">REAL-TIME MULTIMODAL VISION</p>
        <h1>AI Video Diagnosis<span className="purple-text">.</span></h1>
        <p style={{ maxWidth: 660, lineHeight: 1.8, fontSize: 13, color: 'var(--muted)' }}>
          Real-time crop diagnosis via Gemini Vision. Point your camera at foliage, soil, or fruit for live analysis and treatment steps.
        </p>
      </header>

      {/* Hidden canvas for frame capture */}
      <canvas ref={canvasRef} className="hidden" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Video Feed */}
        <div className="lg:col-span-2">
          <div className="panel overflow-hidden relative">
            {/* Video Area */}
            <div className="aspect-video bg-black relative flex items-center justify-center">
              {isCallActive ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${!isVideoOn ? 'hidden' : ''}`}
                  />
                  {!isVideoOn && (
                    <div className="flex flex-col items-center gap-4">
                      <VideoOff className="w-16 h-16 text-slate-600" />
                      <p className="text-slate-400 font-medium">Camera Off</p>
                    </div>
                  )}
                  {/* AI Overlay */}
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-black/60 backdrop-blur-md rounded-full">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                      <span className="text-xs font-semibold text-white">LIVE</span>
                    </div>
                    <div className="flex gap-2">
                      {isAnalyzing && (
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/20 backdrop-blur-md border border-amber-500/30 rounded-full">
                          <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                          <span className="text-xs font-semibold text-amber-300">Analyzing...</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 px-3 py-1.5 bg-purple-500/20 backdrop-blur-md border border-purple-500/30 rounded-full">
                        <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                        <span className="text-xs font-semibold text-purple-300">Gemini Vision Active</span>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center gap-4 text-center p-6">
                  <div className="w-20 h-20 rounded-3xl bg-purple-950/60 border border-purple-800/40 text-purple-400 flex items-center justify-center">
                    <Camera className="w-10 h-10" />
                  </div>
                  <div>
                    <p className="text-white font-semibold text-lg">Start AI Video Diagnosis</p>
                    <p className="text-slate-400 text-sm mt-1">Point your camera at your crops for real-time analysis</p>
                  </div>
                </div>
              )}
            </div>

            {/* Controls Bar */}
            <div className="p-4 sm:p-5 farm-inset border-t border-[var(--line)] flex items-center justify-center gap-4">
              {isCallActive ? (
                <>
                  <button onClick={toggleMic} className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${isMicOn ? 'btn-secondary' : 'bg-red-500/20 border border-red-500/30 text-red-500'}`} title={isMicOn ? 'Mute' : 'Unmute'}>
                    {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                  </button>
                  <button onClick={toggleVideo} className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${isVideoOn ? 'btn-secondary' : 'bg-red-500/20 border border-red-500/30 text-red-500'}`} title={isVideoOn ? 'Turn camera off' : 'Turn camera on'}>
                    {isVideoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                  </button>
                  <button onClick={captureManually} disabled={isAnalyzing} className="btn-primary w-12 h-12 rounded-xl p-0" title="Capture and analyze frame now">
                    <Camera className="w-5 h-5" />
                  </button>
                  <button onClick={endCall} className="w-12 h-12 rounded-xl bg-red-600 hover:bg-red-500 text-white flex items-center justify-center transition-all cursor-pointer shadow-sm" title="End call">
                    <PhoneOff className="w-5 h-5" />
                  </button>
                </>
              ) : (
                <button onClick={startCall} disabled={isConnecting} className="button button-purple text-sm px-6 py-3 flex items-center gap-3">
                  {isConnecting ? (
                    <><Loader2 className="w-5 h-5 animate-spin" />Connecting...</>
                  ) : (
                    <><Phone className="w-5 h-5" />Start AI Video Call</>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* AI Transcript Panel */}
        <div className="panel p-6 flex flex-col h-full">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[var(--line)]">
            <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-300 flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold">AI Analysis Feed</h3>
              <p className="eyebrow" style={{ color: isCallActive ? 'var(--purple)' : 'var(--muted)' }}>
                {isCallActive ? 'Streaming Live' : 'Standby'}
              </p>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto max-h-[400px]">
            {aiTranscript.length > 0 ? (
              aiTranscript.map((msg, i) => (
                <div key={i} className="farm-inset p-4 rounded-xl text-sm leading-relaxed animate-fade-in">
                  <p className="eyebrow mb-1">Analysis #{i + 1}</p>
                  <p>{msg}</p>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-center py-12">
                <AlertCircle className="w-8 h-8" style={{ color: 'var(--muted)' }} />
                <p className="text-sm" style={{ color: 'var(--muted)' }}>
                  Start a video call to receive real-time AI crop analysis
                </p>
              </div>
            )}
          </div>

          {/* How It Works */}
          <div className="mt-6 farm-inset p-4 rounded-xl">
            <p className="eyebrow mb-2">How It Works</p>
            <div className="space-y-1.5 text-xs" style={{ color: 'var(--muted)' }}>
              <p>📷 Camera captures frames every 5 seconds</p>
              <p>🧠 Gemini Vision API analyzes each frame</p>
              <p>🌿 AI identifies diseases, pests, nutrient deficiencies</p>
              <p>💊 Instant treatment recommendations provided</p>
              <p>📸 Manual capture button for on-demand analysis</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
