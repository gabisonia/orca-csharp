import { spawn } from 'node:child_process'

// Children start detached in their own process group, so this stops the processes they start too.
export function terminate(child) {
  if (!child?.pid) return
  if (process.platform === 'win32') {
    const killer = spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
    killer.on('error', () => child.kill())
  } else {
    try { process.kill(-child.pid, 'SIGTERM') } catch {}
    const timer = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL') } catch {} }, 1500)
    child.once('close', () => {
      try { process.kill(-child.pid, 0) } catch { clearTimeout(timer) }
    })
    timer.unref()
  }
}
