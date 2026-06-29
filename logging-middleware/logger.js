const axios = require('axios')

const LOG_API = 'http://4.224.186.213/evaluation-service/logs'
const validStacks = new Set(['backend', 'frontend'])
const validLevels = new Set(['debug', 'info', 'warn', 'error', 'fatal'])
const validPackages = new Set([
    'cache',
    'controller',
    'cron_job',
    'db',
    'domain',
    'handler',
    'repository',
    'route',
    'service'
])

const normalize = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '')

const validateInput = (stack, level, pkg, message) => {
    const normalizedStack = normalize(stack)
    const normalizedLevel = normalize(level)
    const normalizedPackage = normalize(pkg)

    if (!validStacks.has(normalizedStack)) {
        throw new Error(`Invalid stack: ${stack}`)
    }

    if (!validLevels.has(normalizedLevel)) {
        throw new Error(`Invalid level: ${level}`)
    }

    if (!validPackages.has(normalizedPackage)) {
        throw new Error(`Invalid package: ${pkg}`)
    }

    if (typeof message !== 'string' || !message.trim()) {
        throw new Error('message must be a non-empty string')
    }

    return {
        stack: normalizedStack,
        level: normalizedLevel,
        package: normalizedPackage,
        message: message.trim()
    }
}

const Log = async (stack, level, pkg, message) => {
    const payload = validateInput(stack, level, pkg, message)

    const response = await axios.post(LOG_API, payload, {
        headers: { 'Content-Type': 'application/json' }
    })

    return response.data
}

module.exports = { Log }
