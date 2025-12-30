const isDev = import.meta.env.DEV

type LoggerMethod = (...args: unknown[]) => void

const noop: LoggerMethod = () => {}

const createMethod = (fn: LoggerMethod, alwaysLog = false): LoggerMethod => {
  if (alwaysLog) {
    return fn
  }

  return (...args: unknown[]) => {
    if (isDev) fn(...args)
  }
}

export const logger = {
  log: createMethod(console.log.bind(console)),
  info: createMethod(console.info.bind(console)),
  warn: createMethod(console.warn.bind(console)),
  debug: createMethod(console.debug.bind(console)),
  error: createMethod(console.error.bind(console), true)
}

export const setupLogger = () => {
  if (!isDev) {
    console.log = noop
    console.info = noop
    console.debug = noop
  }
}


