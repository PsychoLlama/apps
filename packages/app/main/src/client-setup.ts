/**
 * Runs in the browser before the app hydrates.
 * @module
 */
import '@lib/observability/register/page';
import { openLatestBuild } from '@lib/service-worker/client';

await openLatestBuild();
