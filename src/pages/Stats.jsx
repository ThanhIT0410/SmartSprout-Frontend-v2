import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import DeviceLayout from '../components/DeviceLayout'
import ErrorPopup from '../components/ErrorPopup'
import { subscribeToDeviceData, unsubscribeFromDeviceData } from '../services/websocketService'
import '../styles/Stats.css'

function Stats() {
  const { deviceUserId } = useParams()
  const navigate = useNavigate()
  const [deviceId, setDeviceId] = useState(null)
  const [pumpTime, setPumpTime] = useState(30)
  const [waterLevel, setWaterLevel] = useState(0)
  const [lastUpdate, setLastUpdate] = useState('')
  const [historyData, setHistoryData] = useState([])
  const [pumpHistory, setPumpHistory] = useState([])
  const [showError, setShowError] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [isPumping, setIsPumping] = useState(false)
  const [isStopping, setIsStopping] = useState(false)
  const [sensorData, setSensorData] = useState({
    temperature: { value: '0.0°C', icon: '🌡️', name: 'Nhiệt độ' },
    airHumidity: { value: '0.0%', icon: '💨', name: 'Độ ẩm không khí' },
    soilHumidity: { value: '0.0%', icon: '🌱', name: 'Độ ẩm đất' },
    lightIntensity: { value: '0 lux', icon: '☀️', name: 'Cường độ sáng' }
  })

  // Format timestamp từ Long thành ngày giờ Việt Nam
  const formatTimestamp = (timestamp) => {
    if (!timestamp) return ''
    const date = new Date(timestamp)
    return date.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  // Map status sang text tiếng Việt
  const getStatusText = (status) => {
    if (!status) return ''
    const statusLower = status.toLowerCase()
    switch (statusLower) {
      case 'pending':
        return 'Chưa hoàn thành'
      case 'accomplished':
        return 'Đã hoàn thành'
      case 'interrupted':
        return 'Dừng'
      default:
        return status || ''
    }
  }

  // Map status sang class CSS
  const getStatusClass = (status) => {
    if (!status) return ''
    const statusLower = status.toLowerCase()
    switch (statusLower) {
      case 'pending':
        return 'status-pending'
      case 'accomplished':
        return 'status-accomplished'
      case 'interrupted':
        return 'status-interrupted'
      default:
        return ''
    }
  }

  // Lấy dữ liệu lịch sử từ API
  const fetchHistoryData = async (deviceId) => {
    try {
      const apiBaseUrl = import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:8080'
      const getCookie = (name) => {
        const value = `; ${document.cookie}`
        const parts = value.split(`; ${name}=`)
        if (parts.length === 2) return parts.pop().split(';').shift()
        return null
      }
      const token = getCookie('token')
      
      const headers = {
        'Content-Type': 'application/json',
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const response = await fetch(`${apiBaseUrl}/api/history/sensor-data/${deviceId}`, {
        method: 'GET',
        headers,
        credentials: 'include',
      })

      if (response.ok) {
        const data = await response.json()
        console.log('Fetched history data from API:', data)
        
        // Normalize dữ liệu: convert createdAt (ISO string) sang timestamp (milliseconds)
        const normalizedData = (data || []).map(item => {
          let timestamp = Date.now()
          if (item.createdAt) {
            const date = new Date(item.createdAt)
            if (!isNaN(date.getTime())) {
              timestamp = date.getTime()
            }
          }
          return {
            ...item,
            timestamp: timestamp
          }
        })
        
        console.log('Normalized history data:', normalizedData)
        setHistoryData(normalizedData)
      } else {
        console.error('Failed to fetch history data:', response.status, response.statusText)
        setHistoryData([])
      }
    } catch (err) {
      console.error('Fetch history data error:', err)
      setHistoryData([])
    }
  }

  // Lấy lịch sử pump commands từ API
  const fetchPumpHistory = async (deviceId) => {
    try {
      const apiBaseUrl = import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:8080'
      const getCookie = (name) => {
        const value = `; ${document.cookie}`
        const parts = value.split(`; ${name}=`)
        if (parts.length === 2) return parts.pop().split(';').shift()
        return null
      }
      const token = getCookie('token')
      
      const headers = {
        'Content-Type': 'application/json',
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const response = await fetch(`${apiBaseUrl}/api/history/pump-commands/${deviceId}`, {
        method: 'GET',
        headers,
        credentials: 'include',
      })

      if (response.ok) {
        const data = await response.json()
        // Format dữ liệu: chuyển createdAt thành time string
        const formattedData = (data || []).map(item => ({
          time: formatTimestamp(item.createdAt),
          duration: item.duration || 0,
          status: item.status || ''
        }))
        setPumpHistory(formattedData)
      }
    } catch (err) {
      console.error('Fetch pump history error:', err)
    }
  }

  // Tính toán 16 mốc dữ liệu từ history data (mỗi mốc cách 3h, tổng 48h)
  // Nếu không đủ 16 điểm dữ liệu, đặt mặc định bằng 0
  const calculateChartPoints = (dataArray, fieldName, minValue = 0, maxValue = 100) => {
    const points = []
    const now = Date.now()

    // Tính toán 16 mốc (mỗi mốc cách 3h, bắt đầu từ -45h đến 0h)
    for (let i = 0; i < 16; i++) {
      const targetTime = now - (45 - i * 3) * 60 * 60 * 1000 // -45h, -42h, ..., -3h, 0h
      const x = (i / 15) * 400

      let value = 0 // Giá trị mặc định = 0

      // Tìm dữ liệu gần nhất với targetTime nếu có dữ liệu từ API
      if (dataArray && dataArray.length > 0) {
        // Sắp xếp dữ liệu theo timestamp (đã được map từ createdAt)
        const sortedData = [...dataArray].sort((a, b) => {
          const timeA = a.timestamp || a.createdAt || 0
          const timeB = b.timestamp || b.createdAt || 0
          return timeA - timeB
        })
        
        let closestData = null
        let minDiff = Infinity
        
        for (let j = 0; j < sortedData.length; j++) {
          const itemTime = sortedData[j].timestamp || sortedData[j].createdAt || 0
          const diff = Math.abs(itemTime - targetTime)
          if (diff < minDiff) {
            minDiff = diff
            closestData = sortedData[j]
          }
        }

        // Chỉ dùng dữ liệu nếu tìm thấy trong khoảng ±6h và có giá trị hợp lệ
        if (closestData && minDiff <= 6 * 60 * 60 * 1000) {
          const fieldValue = closestData[fieldName]
          if (fieldValue !== undefined && fieldValue !== null && !isNaN(fieldValue)) {
            value = parseFloat(fieldValue)
          }
        }
      }

      // Clamp giá trị trong khoảng min-max và tính toán tọa độ y
      const clampedValue = Math.max(minValue, Math.min(maxValue, value))
      const y = 200 - ((clampedValue - minValue) / (maxValue - minValue)) * 200
      points.push(`${x},${y}`)
    }

    return points.join(' ')
  }

  // Tính toán các mốc thời gian trên trục hoành dựa trên dữ liệu thật
  const calculateTimeLabels = (dataArray) => {
    const now = Date.now()
    const labels = []
    const xPositions = [0, 133.33, 266.67, 400] // 4 mốc chia đều trên trục hoành
    
    // Tính toán 4 mốc thời gian tương ứng với các điểm: 0, 5, 10, 15
    for (let i = 0; i < 4; i++) {
      const pointIndex = i * 5 // 0, 5, 10, 15
      const targetTime = now - (45 - pointIndex * 3) * 60 * 60 * 1000
      
      let timeLabel = ''
      
      // Tìm dữ liệu gần nhất với targetTime
      if (dataArray && dataArray.length > 0) {
        let closestData = null
        let minDiff = Infinity
        
        for (let j = 0; j < dataArray.length; j++) {
          const itemTime = dataArray[j].timestamp || 0
          const diff = Math.abs(itemTime - targetTime)
          if (diff < minDiff) {
            minDiff = diff
            closestData = dataArray[j]
          }
        }
        
        // Nếu tìm thấy dữ liệu trong khoảng ±6h, sử dụng createdAt của nó
        if (closestData && minDiff <= 6 * 60 * 60 * 1000 && closestData.createdAt) {
          const date = new Date(closestData.createdAt)
          if (!isNaN(date.getTime())) {
            // Format: "DD/MM HH:mm"
            const day = String(date.getDate()).padStart(2, '0')
            const month = String(date.getMonth() + 1).padStart(2, '0')
            const hours = String(date.getHours()).padStart(2, '0')
            const minutes = String(date.getMinutes()).padStart(2, '0')
            timeLabel = `${day}/${month} ${hours}:${minutes}`
          }
        }
      }
      
      // Nếu không tìm thấy dữ liệu, tính toán thời gian dựa trên targetTime
      if (!timeLabel) {
        const date = new Date(targetTime)
        const day = String(date.getDate()).padStart(2, '0')
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const hours = String(date.getHours()).padStart(2, '0')
        const minutes = String(date.getMinutes()).padStart(2, '0')
        timeLabel = `${day}/${month} ${hours}:${minutes}`
      }
      
      labels.push({
        x: xPositions[i],
        text: timeLabel
      })
    }
    
    return labels
  }

  useEffect(() => {
    // Lấy deviceId từ sessionStorage hoặc fetch từ API
    const getDeviceId = async () => {
      // Thử lấy từ sessionStorage trước
      const savedDeviceId = sessionStorage.getItem(`deviceId_${deviceUserId}`)
      if (savedDeviceId) {
        setDeviceId(savedDeviceId)
        return
      }

      // Nếu không có trong sessionStorage, fetch từ API
      try {
        const apiBaseUrl = import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:8080'
        const getCookie = (name) => {
          const value = `; ${document.cookie}`
          const parts = value.split(`; ${name}=`)
          if (parts.length === 2) return parts.pop().split(';').shift()
          return null
        }
        const token = getCookie('token')
        
        const headers = {
          'Content-Type': 'application/json',
        }
        
        if (token) {
          headers['Authorization'] = `Bearer ${token}`
        }

        // Fetch danh sách devices và tìm device có deviceUserId tương ứng
        const response = await fetch(`${apiBaseUrl}/api/devices`, {
          method: 'GET',
          headers,
          credentials: 'include',
        })
        
        if (response.ok) {
          const devices = await response.json()
          const device = devices.find(d => d.deviceUserId === deviceUserId)
          if (device && device.deviceId) {
            setDeviceId(device.deviceId)
            // Lưu vào sessionStorage để dùng lần sau
            sessionStorage.setItem(`deviceId_${deviceUserId}`, device.deviceId)
          }
        }
      } catch (err) {
        console.error('Fetch device info error:', err)
      }
    }

    getDeviceId()
  }, [deviceUserId])

  useEffect(() => {
    if (!deviceId) return

    // Subscribe vào WebSocket topic
    const handleMessage = (data) => {
      console.log('Received device data:', data)
      
      // Cập nhật temperature
      if (data.temperature !== undefined && data.temperature !== null) {
        setSensorData(prev => ({
          ...prev,
          temperature: { ...prev.temperature, value: `${parseFloat(data.temperature).toFixed(1)}°C` }
        }))
      }
      
      // Cập nhật humidity (độ ẩm không khí)
      if (data.humidity !== undefined && data.humidity !== null) {
        setSensorData(prev => ({
          ...prev,
          airHumidity: { ...prev.airHumidity, value: `${parseFloat(data.humidity).toFixed(1)}%` }
        }))
      }
      
      // Cập nhật moisture (độ ẩm đất)
      if (data.moisture !== undefined && data.moisture !== null) {
        setSensorData(prev => ({
          ...prev,
          soilHumidity: { ...prev.soilHumidity, value: `${parseFloat(data.moisture).toFixed(1)}%` }
        }))
      }
      
      // Cập nhật brightness (cường độ ánh sáng)
      if (data.brightness !== undefined && data.brightness !== null) {
        setSensorData(prev => ({
          ...prev,
          lightIntensity: { ...prev.lightIntensity, value: `${Math.round(data.brightness)} lux` }
        }))
      }
      
      // Cập nhật waterLevel (mực nước) - payload dùng "waterlevel" (viết liền)
      const waterLevelValue = data.waterlevel !== undefined ? data.waterlevel : data.waterLevel
      if (waterLevelValue !== undefined && waterLevelValue !== null) {
        setWaterLevel(Math.round(waterLevelValue))
      }
      
      // Cập nhật lastUpdate từ timestamp
      if (data.timestamp !== undefined && data.timestamp !== null) {
        setLastUpdate(formatTimestamp(data.timestamp))
      }
    }

    subscribeToDeviceData(deviceId, handleMessage).catch(err => {
      console.error('Error subscribing to device data:', err)
    })

    // Fetch lịch sử dữ liệu cho charts
    fetchHistoryData(deviceId)
    
    // Fetch lịch sử pump commands
    fetchPumpHistory(deviceId)

    // Cleanup: unsubscribe khi component unmount
    return () => {
      if (deviceId) {
        unsubscribeFromDeviceData(deviceId)
      }
    }
  }, [deviceId])

  // Tự động ẩn error popup sau 5 giây
  useEffect(() => {
    if (showError) {
      const timer = setTimeout(() => {
        setShowError(false)
        setErrorMessage('')
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [showError])

  // Handler cho nút "Tưới ngay"
  const handlePumpNow = async () => {
    if (!deviceUserId || pumpTime <= 0) return

    // Kiểm tra mực nước trước khi tưới
    if (waterLevel < 5) {
      setErrorMessage('Lượng nước trong bình tưới không đủ')
      setShowError(true)
      return
    }

    setIsPumping(true)
    try {
      const apiBaseUrl = import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:8080'
      const getCookie = (name) => {
        const value = `; ${document.cookie}`
        const parts = value.split(`; ${name}=`)
        if (parts.length === 2) return parts.pop().split(';').shift()
        return null
      }
      const token = getCookie('token')
      
      const headers = {
        'Content-Type': 'application/json',
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const response = await fetch(`${apiBaseUrl}/api/devices/${deviceUserId}/watering?duration=${pumpTime}`, {
        method: 'POST',
        headers,
        credentials: 'include',
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        const errorMsg = data.error || 'Có lỗi xảy ra. Vui lòng thử lại.'
        setErrorMessage(errorMsg)
        setShowError(true)
        setIsPumping(false)
        return
      }
      
      const data = await response.json()
      if (data.error) {
        setErrorMessage(data.error)
        setShowError(true)
        setIsPumping(false)
        return
      } else {
        // Refresh pump history sau khi bơm thành công
        if (deviceId) {
          fetchPumpHistory(deviceId)
        }
      }
    } catch (err) {
      console.error('Pump now error:', err)
      setErrorMessage('Có lỗi xảy ra. Vui lòng thử lại.')
      setShowError(true)
    } finally {
      setIsPumping(false)
    }
  }

  // Handler cho nút "Dừng tưới"
  const handleStopWatering = async () => {
    if (!deviceUserId) return

    setIsStopping(true)
    try {
      const apiBaseUrl = import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:8080'
      const getCookie = (name) => {
        const value = `; ${document.cookie}`
        const parts = value.split(`; ${name}=`)
        if (parts.length === 2) return parts.pop().split(';').shift()
        return null
      }
      const token = getCookie('token')
      
      const headers = {
        'Content-Type': 'application/json',
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const response = await fetch(`${apiBaseUrl}/api/devices/${deviceUserId}/watering/stop`, {
        method: 'POST',
        headers,
        credentials: 'include',
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        const errorMsg = data.error || 'Có lỗi xảy ra. Vui lòng thử lại.'
        setErrorMessage(errorMsg)
        setShowError(true)
        setIsStopping(false)
        return
      }
      
      const data = await response.json()
      if (data.error) {
        setErrorMessage(data.error)
        setShowError(true)
        setIsStopping(false)
        return
      } else {
        // Refresh pump history sau khi dừng thành công
        if (deviceId) {
          fetchPumpHistory(deviceId)
        }
      }
    } catch (err) {
      console.error('Stop watering error:', err)
      setErrorMessage('Có lỗi xảy ra. Vui lòng thử lại.')
      setShowError(true)
    } finally {
      setIsStopping(false)
    }
  }

  return (
    <>
      <DeviceLayout backTo="homepage" waterLevel={waterLevel} lastUpdate={lastUpdate} />
      <ErrorPopup
        show={showError}
        message={errorMessage}
        onClose={() => { setShowError(false); setErrorMessage('') }}
      />
      <div className="stats-content">
        <div className="pump-history">
          <div className="pump-top-section">
            <img src="/pump.png" alt="Pump" className="pump-image" />
            <div className="pump-controls">
              <div className="pump-time-control">
                <input
                  type="range"
                  min="0"
                  max="60"
                  value={pumpTime}
                  onChange={(e) => setPumpTime(parseInt(e.target.value))}
                  className="pump-time-slider"
                />
                <div className="pump-time-value">{pumpTime} phút</div>
              </div>
              <div className="pump-buttons">
                <button 
                  className="pump-button pump-now" 
                  onClick={handlePumpNow}
                  disabled={isPumping || isStopping}
                >
                  {isPumping ? 'Đang xử lý...' : 'Tưới'}
                </button>
                <button 
                  className="pump-button pump-stop"
                  onClick={handleStopWatering}
                  disabled={isPumping || isStopping}
                >
                  {isStopping ? 'Đang xử lý...' : 'Dừng'}
                </button>
                <button 
                  className="pump-button pump-schedule"
                  onClick={() => navigate(`/schedules/${deviceUserId}`)}
                >
                  Đặt lịch
                </button>
              </div>
            </div>
          </div>
          <div className="pump-history-table">
            <table className="pump-table">
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Thời lượng bơm</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {pumpHistory.map((record, index) => (
                  <tr key={index}>
                    <td>{record.time}</td>
                    <td>{record.duration} phút</td>
                    <td>
                      <span className={`status-badge ${getStatusClass(record.status)}`}>
                        {getStatusText(record.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="stats">
          <div className="stat-temperature">
            <div className="stat-header">
              <div className="stat-title-section">
                <svg className="stat-icon" viewBox="0 0 16 16" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M8 14a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3"/>
                  <path d="M8 0a2.5 2.5 0 0 0-2.5 2.5v7.55a3.5 3.5 0 1 0 5 0V2.5A2.5 2.5 0 0 0 8 0M6.5 2.5a1.5 1.5 0 1 1 3 0v7.987l.167.15a2.5 2.5 0 1 1-3.333 0l.166-.15z"/>
                </svg>
                <span className="stat-title">Nhiệt độ</span>
              </div>
              <div className="stat-value">{sensorData.temperature.value}</div>
            </div>
            <div className="stat-chart">
              <svg className="chart-svg" viewBox="-30 0 430 210" preserveAspectRatio="xMinYMin meet">
                <defs>
                  <linearGradient id="gradient-temp" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#E74C3C" stopOpacity="0.3"/>
                    <stop offset="100%" stopColor="#E74C3C" stopOpacity="0"/>
                  </linearGradient>
                </defs>
                {/* Trục tung */}
                <line x1="0" y1="0" x2="0" y2="200" stroke="#ccc" strokeWidth="1"/>
                {/* Trục hoành */}
                <line x1="0" y1="200" x2="400" y2="200" stroke="#ccc" strokeWidth="1"/>
                {/* Grid lines cho trục tung */}
                <line x1="0" y1="0" x2="400" y2="0" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                <line x1="0" y1="50" x2="400" y2="50" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                <line x1="0" y1="100" x2="400" y2="100" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                <line x1="0" y1="150" x2="400" y2="150" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                {/* Labels cho trục tung */}
                <g className="chart-y-labels">
                  <text x="-5" y="5" textAnchor="end" fontSize="10" fill="#666">100</text>
                  <text x="-5" y="55" textAnchor="end" fontSize="10" fill="#666">75</text>
                  <text x="-5" y="105" textAnchor="end" fontSize="10" fill="#666">50</text>
                  <text x="-5" y="155" textAnchor="end" fontSize="10" fill="#666">25</text>
                  <text x="-5" y="205" textAnchor="end" fontSize="10" fill="#666">0</text>
                </g>
                {/* 16 mốc dữ liệu, mỗi mốc cách 3h, tổng 48h */}
                <polyline
                  className="chart-line"
                  points={calculateChartPoints(historyData, 'temperature', 0, 50)}
                  fill="none"
                  stroke="#E74C3C"
                  strokeWidth="2"
                />
                <polygon
                  className="chart-area"
                  points={`${calculateChartPoints(historyData, 'temperature', 0, 50)} 400,200 0,200`}
                  fill="url(#gradient-temp)"
                />
                {/* 4 label thời gian dựa trên dữ liệu thật */}
                <g className="chart-labels">
                  {calculateTimeLabels(historyData).map((label, idx) => (
                    <text 
                      key={idx}
                      x={label.x} 
                      y="195" 
                      textAnchor={idx === 0 ? "start" : idx === 3 ? "end" : "middle"} 
                      fontSize="10" 
                      fill="#666"
                    >
                      {label.text}
                    </text>
                  ))}
                </g>
              </svg>
            </div>
          </div>
          <div className="stat-moisture">
            <div className="stat-header">
              <div className="stat-title-section">
                <svg className="stat-icon" viewBox="0 0 16 16" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M.036 3.314a.5.5 0 0 1 .65-.278l1.757.703a1.5 1.5 0 0 0 1.114 0l1.014-.406a2.5 2.5 0 0 1 1.857 0l1.015.406a1.5 1.5 0 0 0 1.114 0l1.014-.406a2.5 2.5 0 0 1 1.857 0l1.015.406a1.5 1.5 0 0 0 1.114 0l1.757-.703a.5.5 0 1 1 .372.928l-1.758.703a2.5 2.5 0 0 1-1.857 0l-1.014-.406a1.5 1.5 0 0 0-1.114 0l-1.015.406a2.5 2.5 0 0 1-1.857 0l-1.014-.406a1.5 1.5 0 0 0-1.114 0l-1.015.406a2.5 2.5 0 0 1-1.857 0L.314 3.964a.5.5 0 0 1-.278-.65m0 3a.5.5 0 0 1 .65-.278l1.757.703a1.5 1.5 0 0 0 1.114 0l1.014-.406a2.5 2.5 0 0 1 1.857 0l1.015.406a1.5 1.5 0 0 0 1.114 0l1.014-.406a2.5 2.5 0 0 1 1.857 0l1.015.406a1.5 1.5 0 0 0 1.114 0l1.757-.703a.5.5 0 1 1 .372.928l-1.758.703a2.5 2.5 0 0 1-1.857 0l-1.014-.406a1.5 1.5 0 0 0-1.114 0l-1.015.406a2.5 2.5 0 0 1-1.857 0l-1.014-.406a1.5 1.5 0 0 0-1.114 0l-1.015.406a2.5 2.5 0 0 1-1.857 0L.314 6.964a.5.5 0 0 1-.278-.65m0 3a.5.5 0 0 1 .65-.278l1.757.703a1.5 1.5 0 0 0 1.114 0l1.014-.406a2.5 2.5 0 0 1 1.857 0l1.015.406a1.5 1.5 0 0 0 1.114 0l1.014-.406a2.5 2.5 0 0 1 1.857 0l1.015.406a1.5 1.5 0 0 0 1.114 0l1.757-.703a.5.5 0 1 1 .372.928l-1.758.703a2.5 2.5 0 0 1-1.857 0l-1.014-.406a1.5 1.5 0 0 0-1.114 0l-1.015.406a2.5 2.5 0 0 1-1.857 0l-1.014-.406a1.5 1.5 0 0 0-1.114 0l-1.015.406a2.5 2.5 0 0 1-1.857 0L.314 9.964a.5.5 0 0 1-.278-.65m0 3a.5.5 0 0 1 .65-.278l1.757.703a1.5 1.5 0 0 0 1.114 0l1.014-.406a2.5 2.5 0 0 1 1.857 0l1.015.406a1.5 1.5 0 0 0 1.114 0l1.014-.406a2.5 2.5 0 0 1 1.857 0l1.015.406a1.5 1.5 0 0 0 1.114 0l1.757-.703a.5.5 0 1 1 .372.928l-1.758.703a2.5 2.5 0 0 1-1.857 0l-1.014-.406a1.5 1.5 0 0 0-1.114 0l-1.015.406a2.5 2.5 0 0 1-1.857 0l-1.014-.406a1.5 1.5 0 0 0-1.114 0l-1.015.406a2.5 2.5 0 0 1-1.857 0l-1.757-.703a.5.5 0 0 1-.278-.65"/>
                </svg>
                <span className="stat-title">Độ ẩm không khí</span>
              </div>
              <div className="stat-value">{sensorData.airHumidity.value}</div>
            </div>
            <div className="stat-chart">
              <svg className="chart-svg" viewBox="-30 0 430 210" preserveAspectRatio="xMinYMin meet">
                <defs>
                  <linearGradient id="gradient-moisture" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#3498DB" stopOpacity="0.3"/>
                    <stop offset="100%" stopColor="#3498DB" stopOpacity="0"/>
                  </linearGradient>
                </defs>
                {/* Trục tung */}
                <line x1="0" y1="0" x2="0" y2="200" stroke="#ccc" strokeWidth="1"/>
                {/* Trục hoành */}
                <line x1="0" y1="200" x2="400" y2="200" stroke="#ccc" strokeWidth="1"/>
                {/* Grid lines cho trục tung */}
                <line x1="0" y1="0" x2="400" y2="0" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                <line x1="0" y1="50" x2="400" y2="50" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                <line x1="0" y1="100" x2="400" y2="100" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                <line x1="0" y1="150" x2="400" y2="150" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                {/* Labels cho trục tung */}
                <g className="chart-y-labels">
                  <text x="-5" y="5" textAnchor="end" fontSize="10" fill="#666">100</text>
                  <text x="-5" y="55" textAnchor="end" fontSize="10" fill="#666">75</text>
                  <text x="-5" y="105" textAnchor="end" fontSize="10" fill="#666">50</text>
                  <text x="-5" y="155" textAnchor="end" fontSize="10" fill="#666">25</text>
                  <text x="-5" y="205" textAnchor="end" fontSize="10" fill="#666">0</text>
                </g>
                <polyline
                  className="chart-line"
                  points={calculateChartPoints(historyData, 'humidity', 0, 100)}
                  fill="none"
                  stroke="#3498DB"
                  strokeWidth="2"
                />
                <polygon
                  className="chart-area"
                  points={`${calculateChartPoints(historyData, 'humidity', 0, 100)} 400,200 0,200`}
                  fill="url(#gradient-moisture)"
                />
                <g className="chart-labels">
                  {calculateTimeLabels(historyData).map((label, idx) => (
                    <text 
                      key={idx}
                      x={label.x} 
                      y="195" 
                      textAnchor={idx === 0 ? "start" : idx === 3 ? "end" : "middle"} 
                      fontSize="10" 
                      fill="#666"
                    >
                      {label.text}
                    </text>
                  ))}
                </g>
              </svg>
            </div>
          </div>
          <div className="stat-humidity">
            <div className="stat-header">
              <div className="stat-title-section">
                <svg className="stat-icon" viewBox="0 0 16 16" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M13.5 0a.5.5 0 0 0 0 1H15v2.75h-.5a.5.5 0 0 0 0 1h.5V7.5h-1.5a.5.5 0 0 0 0 1H15v2.75h-.5a.5.5 0 0 0 0 1h.5V15h-1.5a.5.5 0 0 0 0 1h2a.5.5 0 0 0 .5-.5V.5a.5.5 0 0 0-.5-.5zM7 1.5l.364-.343a.5.5 0 0 0-.728 0l-.002.002-.006.007-.022.023-.08.088a29 29 0 0 0-1.274 1.517c-.769.983-1.714 2.325-2.385 3.727C2.368 7.564 2 8.682 2 9.733 2 12.614 4.212 15 7 15s5-2.386 5-5.267c0-1.05-.368-2.169-.867-3.212-.671-1.402-1.616-2.744-2.385-3.727a29 29 0 0 0-1.354-1.605l-.022-.023-.006-.007-.002-.001zm0 0-.364-.343zm-.016.766L7 2.247l.016.019c.24.274.572.667.944 1.144.611.781 1.32 1.776 1.901 2.827H4.14c.58-1.051 1.29-2.046 1.9-2.827.373-.477.706-.87.945-1.144zM3 9.733c0-.755.244-1.612.638-2.496h6.724c.395.884.638 1.741.638 2.496C11 12.117 9.182 14 7 14s-4-1.883-4-4.267"/>
                </svg>
                <span className="stat-title">Độ ẩm đất</span>
              </div>
              <div className="stat-value">{sensorData.soilHumidity.value}</div>
            </div>
            <div className="stat-chart">
              <svg className="chart-svg" viewBox="-30 0 430 210" preserveAspectRatio="xMinYMin meet">
                <defs>
                  <linearGradient id="gradient-humidity" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#9B59B6" stopOpacity="0.3"/>
                    <stop offset="100%" stopColor="#9B59B6" stopOpacity="0"/>
                  </linearGradient>
                </defs>
                {/* Trục tung */}
                <line x1="0" y1="0" x2="0" y2="200" stroke="#ccc" strokeWidth="1"/>
                {/* Trục hoành */}
                <line x1="0" y1="200" x2="400" y2="200" stroke="#ccc" strokeWidth="1"/>
                {/* Grid lines cho trục tung */}
                <line x1="0" y1="0" x2="400" y2="0" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                <line x1="0" y1="50" x2="400" y2="50" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                <line x1="0" y1="100" x2="400" y2="100" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                <line x1="0" y1="150" x2="400" y2="150" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                {/* Labels cho trục tung */}
                <g className="chart-y-labels">
                  <text x="-5" y="5" textAnchor="end" fontSize="10" fill="#666">100</text>
                  <text x="-5" y="55" textAnchor="end" fontSize="10" fill="#666">75</text>
                  <text x="-5" y="105" textAnchor="end" fontSize="10" fill="#666">50</text>
                  <text x="-5" y="155" textAnchor="end" fontSize="10" fill="#666">25</text>
                  <text x="-5" y="205" textAnchor="end" fontSize="10" fill="#666">0</text>
                </g>
                <polyline
                  className="chart-line"
                  points={calculateChartPoints(historyData, 'moisture', 0, 100)}
                  fill="none"
                  stroke="#9B59B6"
                  strokeWidth="2"
                />
                <polygon
                  className="chart-area"
                  points={`${calculateChartPoints(historyData, 'moisture', 0, 100)} 400,200 0,200`}
                  fill="url(#gradient-humidity)"
                />
                <g className="chart-labels">
                  {calculateTimeLabels(historyData).map((label, idx) => (
                    <text 
                      key={idx}
                      x={label.x} 
                      y="195" 
                      textAnchor={idx === 0 ? "start" : idx === 3 ? "end" : "middle"} 
                      fontSize="10" 
                      fill="#666"
                    >
                      {label.text}
                    </text>
                  ))}
                </g>
              </svg>
            </div>
          </div>
          <div className="stat-brightness">
            <div className="stat-header">
              <div className="stat-title-section">
                <svg className="stat-icon" viewBox="0 0 16 16" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M8 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6m0 1a4 4 0 1 0 0-8 4 4 0 0 0 0 8M8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0m0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13m8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5M3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8m10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0m-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0m9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707M4.464 4.465a.5.5 0 0 1-.707 0L2.343 3.05a.5.5 0 1 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .708"/>
                </svg>
                <span className="stat-title">Cường độ sáng</span>
              </div>
              <div className="stat-value">{sensorData.lightIntensity.value}</div>
            </div>
            <div className="stat-chart">
              <svg className="chart-svg" viewBox="-30 0 430 210" preserveAspectRatio="xMinYMin meet">
                <defs>
                  <linearGradient id="gradient-brightness" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#F39C12" stopOpacity="0.3"/>
                    <stop offset="100%" stopColor="#F39C12" stopOpacity="0"/>
                  </linearGradient>
                </defs>
                {/* Trục tung */}
                <line x1="0" y1="0" x2="0" y2="200" stroke="#ccc" strokeWidth="1"/>
                {/* Trục hoành */}
                <line x1="0" y1="200" x2="400" y2="200" stroke="#ccc" strokeWidth="1"/>
                {/* Grid lines cho trục tung */}
                <line x1="0" y1="0" x2="400" y2="0" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                <line x1="0" y1="50" x2="400" y2="50" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                <line x1="0" y1="100" x2="400" y2="100" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                <line x1="0" y1="150" x2="400" y2="150" stroke="#e0e0e0" strokeWidth="0.5" strokeDasharray="2,2"/>
                {/* Labels cho trục tung */}
                <g className="chart-y-labels">
                  <text x="-5" y="5" textAnchor="end" fontSize="10" fill="#666">100</text>
                  <text x="-5" y="55" textAnchor="end" fontSize="10" fill="#666">75</text>
                  <text x="-5" y="105" textAnchor="end" fontSize="10" fill="#666">50</text>
                  <text x="-5" y="155" textAnchor="end" fontSize="10" fill="#666">25</text>
                  <text x="-5" y="205" textAnchor="end" fontSize="10" fill="#666">0</text>
                </g>
                <polyline
                  className="chart-line"
                  points={calculateChartPoints(historyData, 'brightness', 0, 1000)}
                  fill="none"
                  stroke="#F39C12"
                  strokeWidth="2"
                />
                <polygon
                  className="chart-area"
                  points={`${calculateChartPoints(historyData, 'brightness', 0, 1000)} 400,200 0,200`}
                  fill="url(#gradient-brightness)"
                />
                <g className="chart-labels">
                  {calculateTimeLabels(historyData).map((label, idx) => (
                    <text 
                      key={idx}
                      x={label.x} 
                      y="195" 
                      textAnchor={idx === 0 ? "start" : idx === 3 ? "end" : "middle"} 
                      fontSize="10" 
                      fill="#666"
                    >
                      {label.text}
                    </text>
                  ))}
                </g>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default Stats
