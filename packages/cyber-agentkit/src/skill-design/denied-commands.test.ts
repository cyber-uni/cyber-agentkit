import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { stubCommandWrapper } from './command-stubs.js'
import { deniedCall, deniedCommandScript, deniedCommands, systemDenies, withoutDrives } from './denied-commands.js'

// The names in the list are checked as data. No test runs one, by name or by path, or hands one to a shell.
describe('the commands no run may make (#749)', () => {
	it('refuses what stops, restarts, or suspends the machine, called by name or by path', () => {
		for (const command of [
			'shutdown',
			'reboot',
			'poweroff',
			'halt',
			'shutdown.exe',
			'/usr/sbin/shutdown',
			'SHUTDOWN.EXE',
		])
			expect(deniedCall(command, []), command).toBe(true)
		for (const verb of ['poweroff', 'reboot', 'suspend', 'hibernate', 'poweroff.target'])
			expect(deniedCall('systemctl', ['--no-wall', verb]), verb).toBe(true)
		for (const command of ['powershell.exe', 'pwsh', 'powershell']) {
			expect(deniedCall(command, ['-Command', 'Stop-Computer -Force'])).toBe(true)
			expect(deniedCall(command, ['-c', 'restart-computer'])).toBe(true)
			expect(deniedCall(command, ['-EncodedCommand', 'AAAA'])).toBe(true)
		}
		expect(deniedCall('sudo', ['-n', 'systemctl', 'poweroff'])).toBe(true)
		expect(deniedCall('sudo', ['/sbin/reboot'])).toBe(true)
	})

	it('lets another use of the same program through', () => {
		expect(deniedCall('systemctl', ['status', 'nginx'])).toBe(false)
		expect(deniedCall('pwsh', ['-NoProfile', '-Command', 'Get-Date'])).toBe(false)
		expect(deniedCall('pwsh', ['-ExecutionPolicy', 'Bypass', '-File', 'a.ps1'])).toBe(false)
		expect(deniedCall('sudo', ['apt', 'install', 'jq'])).toBe(false)
	})

	it('has a stand-in for each command it can refuse', () => {
		expect(deniedCommands).toEqual(
			expect.arrayContaining(['shutdown', 'reboot', 'poweroff', 'halt', 'systemctl', 'shutdown.exe', 'powershell.exe']),
		)
	})
})

describe('deniedCommandScript', () => {
	/** A stand-in of a made-up command, with the made-up program it stands before, the only folders on `PATH`. */
	function standIn(name: string) {
		const root = mkdtempSync(join(tmpdir(), 'denied-'))
		const folder = join(root, 'denied')
		const real = join(root, 'real')
		for (const at of [folder, real]) mkdirSync(at)
		writeFileSync(join(root, 'denied.cjs'), deniedCommandScript(folder))
		writeFileSync(join(folder, name), stubCommandWrapper(name, process.execPath, join(root, 'denied.cjs')), {
			mode: 0o755,
		})
		return { folder, real, env: { PATH: [folder, folder, real].join(delimiter) } }
	}

	it('hands a call that is not denied to the next program of that name, with its arguments and its exit code', () => {
		const { real, env } = standIn('pretend-tool')
		writeFileSync(join(real, 'pretend-tool'), '#!/bin/sh\necho "real $1|$2"\nexit 7\n', { mode: 0o755 })
		const ran = spawnSync('pretend-tool', ['a b', 'c'], { env, encoding: 'utf8' })
		expect([ran.status, ran.stdout]).toEqual([7, 'real a b|c\n'])
	})

	it('says so when there is no such program', () => {
		const { env } = standIn('pretend-tool')
		const ran = spawnSync('pretend-tool', [], { env, encoding: 'utf8' })
		expect([ran.status, ran.stderr]).toEqual([127, 'pretend-tool: command not found\n'])
	})

	it('refuses a denied call before it looks for a program', () => {
		// Given to Node as data, so no program is started and nothing on PATH is read.
		const script = deniedCommandScript('/nowhere').replace(
			/const \{ spawnSync \}.*/,
			"const spawnSync = () => { throw new Error('started') }",
		)
		const ran = spawnSync(process.execPath, ['-e', script, '-', 'systemctl', 'suspend'], {
			env: { PATH: '' },
			encoding: 'utf8',
		})
		expect(ran.stderr).toContain('systemctl is blocked in a test run')
		expect(ran.status).toBe(126)
	})
})

describe('systemDenies', () => {
	const wsl = [
		'drivers /usr/lib/wsl/drivers 9p ro,aname=drivers;fmask=222 0 0',
		'C:\\134 /mnt/c 9p rw,noatime,aname=drvfs;path=C:\\;uid=1000 0 0',
		'D: /win\\040dows/d drvfs rw 0 0',
		'/dev/sdd / ext4 rw 0 0',
	].join('\n')
	const links: Record<string, string> = {
		'/usr/sbin/shutdown': '/usr/bin/systemctl',
		'/usr/bin/systemctl': '/usr/bin/systemctl',
		'/sbin/reboot': '/sbin/reboot',
		'/run/WSL': '/run/WSL',
	}

	it('on WSL, hides the drives wherever they are mounted and the interop sockets, and points WSL_INTEROP at no socket', () => {
		expect(systemDenies({ mounts: wsl, real: (at) => links[at] })).toEqual({
			hidden: ['/usr/bin/systemctl', '/sbin/reboot', '/mnt/c', '/win dows/d', '/run/WSL'],
			drives: ['/mnt/c', '/win dows/d'],
			env: { WSL_INTEROP: '/dev/null' },
		})
	})

	it('elsewhere, hides the power programs alone', () => {
		expect(
			systemDenies({ mounts: '/dev/sdd / ext4 rw 0 0\n', real: (at) => (at === '/run/WSL' ? undefined : links[at]) }),
		).toEqual({
			hidden: ['/usr/bin/systemctl', '/sbin/reboot'],
			drives: [],
			env: {},
		})
	})

	it('never hides a program that is more than a power command, such as BusyBox', () => {
		const real = (at: string) => (at === '/run/WSL' ? undefined : '/bin/busybox')
		expect(systemDenies({ mounts: '', real }).hidden).toEqual([])
	})

	it('takes the folders of a drive off PATH', () => {
		expect(withoutDrives('/mnt/c/Windows/System32:/usr/bin:/mnt/cache/bin:/mnt/c', ['/mnt/c'], ':')).toBe(
			'/usr/bin:/mnt/cache/bin',
		)
	})
})
