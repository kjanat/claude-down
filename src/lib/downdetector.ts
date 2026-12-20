import { DOWNDETECTOR_URL } from '#claude-down/lib/constants';
import { openCdpTarget } from '#claude-down/lib/downdetector/cdp';
import {
	cleanupBrowser,
	findChrome,
	launchBrowser,
} from '#claude-down/lib/downdetector/chrome';
import {
	detectPossibleProblemsNote,
	pollPogoSnapshot,
} from '#claude-down/lib/downdetector/snapshot';
import {
	checkDownDetectorWithWebView,
	hasBunWebView,
	type WebViewResult,
} from '#claude-down/lib/downdetector/webview';
import type { Signal } from '#claude-down/lib/types';

/** Checks the status of Claude AI on Downdetector.
 *
 * Launches a headless Chromium browser, navigates to the Downdetector status
 * page for Claude AI, and polls for the presence of a "Pogo Snapshot" element
 * that indicates whether there is an outage.
 *
 * If an outage is detected, it extracts the reason from the page.
 *
 * @param chromePath Optional explicit Chrome/Chromium binary to use.
 * @returns A promise of {@linkcode Signal}.
 * @see {@link https://downdetector.com/status/claude-ai/} for the target page.
 */
async function check(chromePath?: string): Promise<Signal> {
	return checkWithBrowser(DOWNDETECTOR_URL, chromePath);
}

async function checkWithBrowser(
	url: string,
	chromePath?: string,
	webView:
		| ((url: string, chromePath?: string) => Promise<WebViewResult>)
		| undefined = hasBunWebView()
			? checkDownDetectorWithWebView
			: undefined,
	cdp = checkWithCdp,
): Promise<Signal> {
	if (webView === undefined) return cdp(url, chromePath);

	const result = await webView(url, chromePath);
	if (result.ok || !('retryWithCdp' in result)) return result;

	const fallback = await cdp(url, chromePath);
	if (fallback.ok) return fallback;

	return {
		ok: false,
		error: `Bun.WebView: ${result.error}; Chrome/CDP: ${fallback.error}`,
	};
}

const CDP_ATTEMPT_TIMEOUT_MS = 40_000;

async function checkWithCdp(url: string, chromePath?: string): Promise<Signal> {
	const chrome = findChrome(chromePath);
	if (chrome === null) {
		return {
			ok: false,
			error:
				'no Chrome/Chromium found; set CLAUDE_DOWN_CHROME or pass --chrome <path>',
		};
	}

	const signal = AbortSignal.timeout(CDP_ATTEMPT_TIMEOUT_MS);
	const launched = await launchBrowser(chrome, signal);
	if (!launched.ok) {
		return launched;
	}

	const {
		browser: { proc, userDataDir, base },
	} = launched;

	let closeTarget: (() => void) | undefined;
	try {
		const target = await openCdpTarget(base, url, signal);
		if (!target.ok) {
			return target;
		}

		closeTarget = target.close;
		const result = await pollPogoSnapshot(target.send, 20_000, signal);

		if (result === null) {
			return { ok: false, error: 'CF challenge not cleared in time' };
		}
		if (result.kind === 'cloudflare-challenge') {
			return { ok: false, error: 'Cloudflare challenge page' };
		}

		if (result.pogo.outage === true) {
			return {
				ok: true,
				down: true,
				reason: result.heading ?? 'outage reported',
			};
		}

		const note = detectPossibleProblemsNote(result.heading);
		if (note !== undefined) {
			return { ok: true, down: false, note };
		}

		return { ok: true, down: false };
	} catch (error) {
		if (signal.aborted) {
			return { ok: false, error: 'Chrome/CDP check timed out' };
		}
		const message = error instanceof Error ? error.message : String(error);
		return { ok: false, error: message };
	} finally {
		try {
			closeTarget?.();
		} finally {
			cleanupBrowser(proc, userDataDir);
		}
	}
}

export { check as checkDownDetector, check as default, checkWithBrowser };
