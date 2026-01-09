import { Client } from '@stomp/stompjs'

let stompClient = null
let subscriptions = new Map()

const getCookie = (name) => {
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) return parts.pop().split(';').shift()
  return null
}

export const connectWebSocket = () => {
  if (stompClient && stompClient.connected) {
    return Promise.resolve(stompClient)
  }

  return new Promise((resolve, reject) => {
    const apiBaseUrl = import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:8080'
    const wsUrl = apiBaseUrl.replace(/^http/, 'ws') + '/ws'
    const token = getCookie('token')

    stompClient = new Client({
      brokerURL: wsUrl,
      connectHeaders: token ? {
        Authorization: `Bearer ${token}`
      } : {},
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        console.log('WebSocket connected')
        resolve(stompClient)
      },
      onStompError: (frame) => {
        console.error('STOMP error:', frame)
        reject(frame)
      },
      onWebSocketError: (error) => {
        console.error('WebSocket error:', error)
        reject(error)
      }
    })

    stompClient.activate()
  })
}

export const subscribeToDeviceData = async (deviceId, callback) => {
  try {
    const client = await connectWebSocket()
    const topic = `/topic/device/${deviceId}/data`
    
    // Unsubscribe nếu đã subscribe trước đó
    if (subscriptions.has(topic)) {
      subscriptions.get(topic).unsubscribe()
    }

    const subscription = client.subscribe(topic, (message) => {
      try {
        const data = JSON.parse(message.body)
        callback(data)
      } catch (err) {
        console.error('Error parsing WebSocket message:', err)
      }
    })

    subscriptions.set(topic, subscription)
    console.log(`Subscribed to ${topic}`)
    return subscription
  } catch (error) {
    console.error('Error subscribing to device data:', error)
    throw error
  }
}

export const unsubscribeFromDeviceData = (deviceId) => {
  const topic = `/topic/device/${deviceId}/data`
  if (subscriptions.has(topic)) {
    subscriptions.get(topic).unsubscribe()
    subscriptions.delete(topic)
    console.log(`Unsubscribed from ${topic}`)
  }
}

export const disconnectWebSocket = () => {
  if (stompClient) {
    subscriptions.forEach((subscription) => {
      subscription.unsubscribe()
    })
    subscriptions.clear()
    stompClient.deactivate()
    stompClient = null
    console.log('WebSocket disconnected')
  }
}

