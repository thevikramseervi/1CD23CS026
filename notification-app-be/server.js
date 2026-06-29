const express = require('express')
const axios = require('axios')
const app = express()
const port = 3001

const NOTIFICATION_API = 'http://4.224.186.213/evaluation-service/notifications'
const ACCESS_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiJ2aWtyYW1zZWVydmkyMDA0QGdtYWlsLmNvbSIsImV4cCI6MTc4MjcxNzc0NywiaWF0IjoxNzgyNzE2ODQ3LCJpc3MiOiJBZmZvcmQgTWVkaWNhbCBUZWNobm9sb2dpZXMgUHJpdmF0ZSBMaW1pdGVkIiwianRpIjoiNGIzMGEwZWMtNTM5NC00YmY1LWFmMDAtYmQyY2NhNjRlY2Q5IiwibG9jYWxlIjoiZW4tSU4iLCJuYW1lIjoiYiB2aWtyYW0gc2VlcnZpIiwic3ViIjoiNjg4MjM1ZTctYzUzZC00OWYwLTg3MDQtYTMyYjRlNDFmZGI4In0sImVtYWlsIjoidmlrcmFtc2VlcnZpMjAwNEBnbWFpbC5jb20iLCJuYW1lIjoiYiB2aWtyYW0gc2VlcnZpIiwicm9sbE5vIjoiMWNkMjNjczAyNiIsImFjY2Vzc0NvZGUiOiJBcG5wVG0iLCJjbGllbnRJRCI6IjY4ODIzNWU3LWM1M2QtNDlmMC04NzA0LWEzMmI0ZTQxZmRiOCIsImNsaWVudFNlY3JldCI6IndNWGN1eldwaGd0TXlzbkMifQ.Vavw_-1KN-TWD6wr5h0k8N_J8pOqDk3ADNZ2fNucwIw'
const apiHeaders = {
  headers: {
    Authorization: `Bearer ${ACCESS_TOKEN}`
  }
}

const typeWeight = (type) => {
  switch ((type || '').toLowerCase()) {
    case 'placement':
      return 3
    case 'result':
      return 2
    case 'event':
      return 1
    default:
      return 0
  }
}

const scoreNotification = (notification) => {
  const baseWeight = typeWeight(notification.Type)
  const timestamp = Date.parse(notification.Timestamp)
  const ageSeconds = isNaN(timestamp) ? 0 : Math.max(0, (Date.now() - timestamp) / 1000)
  const recencyScore = Math.max(0, 10000 - ageSeconds)
  return baseWeight * 10000 + recencyScore
}

const topNotifications = (notifications, limit = 10) => {
  return notifications
    .map((notification) => ({
      ...notification,
      priorityScore: scoreNotification(notification)
    }))
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, limit)
}

app.get('/notifications', async (req, res) => {
  try {
    const response = await axios.get(NOTIFICATION_API, apiHeaders)
    res.json(response.data)
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch notifications',
      details: error.message
    })
  }
})

app.get('/top-notifications', async (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 10
  try {
    const response = await axios.get(NOTIFICATION_API, apiHeaders)
    const notifications = response.data.notifications || []
    const top = topNotifications(notifications, limit)
    res.json({ topNotifications: top })
  } catch (error) {
    res.status(500).json({
      error: 'Failed to compute top notifications',
      details: error.message
    })
  }
})

app.listen(port, () => {
  console.log(`notification service running on port ${port}`)
})
