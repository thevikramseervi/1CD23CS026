const express = require('express')
const axios = require('axios')
const app = express()
const port = 3000

const DEPOT_API = 'http://4.224.186.213/evaluation-service/depots'
const VEHICLE_API = 'http://4.224.186.213/evaluation-service/vehicles'
const ACCESS_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiJ2aWtyYW1zZWVydmkyMDA0QGdtYWlsLmNvbSIsImV4cCI6MTc4MjcxNjY4NiwiaWF0IjoxNzgyNzE1Nzg2LCJpc3MiOiJBZmZvcmQgTWVkaWNhbCBUZWNobm9sb2dpZXMgUHJpdmF0ZSBMaW1pdGVkIiwianRpIjoiZjRhNDBiZjktMTRkZi00OTRhLTk2NTEtNDkwOGQ5YjIzNTUyIiwibG9jYWxlIjoiZW4tSU4iLCJuYW1lIjoiYiB2aWtyYW0gc2VlcnZpIiwic3ViIjoiNjg4MjM1ZTctYzUzZC00OWYwLTg3MDQtYTMyYjRlNDFmZGI4In0sImVtYWlsIjoidmlrcmFtc2VlcnZpMjAwNEBnbWFpbC5jb20iLCJuYW1lIjoiYiB2aWtyYW0gc2VlcnZpIiwicm9sbE5vIjoiMWNkMjNjczAyNiIsImFjY2Vzc0NvZGUiOiJBcG5wVG0iLCJjbGllbnRJRCI6IjY4ODIzNWU3LWM1M2QtNDlmMC04NzA0LWEzMmI0ZTQxZmRiOCIsImNsaWVudFNlY3JldCI6IndNWGN1eldwaGd0TXlzbkMifQ.wqdIGfxYF3isngsEgRPCK44Dj1EJZXtXFTf4GUR70tQ'
const apiHeaders = {
  headers: { Authorization: `Bearer ${ACCESS_TOKEN}` }
}

app.use(express.json())

const selectTasks = (tasks, capacity) => {
    const n = tasks.length
    const dp = Array.from({ length: n + 1 }, () => Array(capacity + 1).fill(0))
    const keep = Array.from({ length: n + 1 }, () => Array(capacity + 1).fill(false))

    for (let i = 1; i <= n; i++) {
        const { Duration: w, Impact: v } = tasks[i - 1]
        for (let cap = 0; cap <= capacity; cap++) {
            if (w <= cap) {
                const take = v + dp[i - 1][cap - w]
                const skip = dp[i - 1][cap]
                if (take > skip) {
                    dp[i][cap] = take
                    keep[i][cap] = true
                } else {
                    dp[i][cap] = skip
                }
            } else {
                dp[i][cap] = dp[i - 1][cap]
            }
        }
    }

    let cap = capacity
    const selected = []
    for (let i = n; i > 0; i--) {
        if (keep[i][cap]) {
            selected.push(tasks[i - 1])
            cap -= tasks[i - 1].Duration
        }
    }

    return selected.reverse()
}

app.get('/', (req, res) => {
    res.send('hello, world!')
})

app.get('/depots', async (req, res) => {
    try {
        const response = await axios.get(DEPOT_API, apiHeaders)
        res.json(response.data)
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch depots', details: error.message })
    }
})

app.get('/vehicles', async (req, res) => {
    try {
        const response = await axios.get(VEHICLE_API, apiHeaders)
        res.json(response.data)
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch vehicles', details: error.message })
    }
})

app.post('/schedule', async (req, res) => {
    const { depotId, availableHours } = req.body
    if (typeof availableHours !== 'number' || availableHours <= 0) {
        return res.status(400).json({ error: 'availableHours must be a positive number' })
    }

    try {
        const vehiclesResponse = await axios.get(VEHICLE_API, apiHeaders)
        const vehicles = vehiclesResponse.data.vehicles || vehiclesResponse.data.tasks || []
        const selected = selectTasks(vehicles, availableHours)
        const totalImpact = selected.reduce((sum, item) => sum + item.Impact, 0)
        const totalHours = selected.reduce((sum, item) => sum + item.Duration, 0)

        res.json({
            depotId,
            availableHours,
            totalHours,
            totalImpact,
            selected
        })
    } catch (error) {
        res.status(500).json({ error: 'Failed to compute schedule', details: error.message })
    }
})

app.listen(port, () => {
    console.log(`server running on port: ${port}`)
})
