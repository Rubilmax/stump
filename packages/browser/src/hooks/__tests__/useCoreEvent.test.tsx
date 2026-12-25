import type { UseCoreEventSubscription } from '@stump/graphql'
import { Api } from '@stump/sdk'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'

import { useCoreEvent } from '../useCoreEvent'

const subscription = vi.hoisted((): { onMessage: (payload: UseCoreEventSubscription) => void } => ({
	onMessage: () => {
		throw new Error('Subscription is not registered')
	},
}))

vi.mock('@stump/client', () => ({
	useGraphQLSubscription: (
		_document: unknown,
		{ onMessage }: { onMessage: typeof subscription.onMessage },
	) => {
		subscription.onMessage = onMessage
		return [null, () => {}]
	},
	useJobStore: () => ({}),
	useSDK: () => ({ sdk: new Api({ baseURL: 'https://stump.test' }) }),
}))

describe('useCoreEvent', () => {
	it('invalidates cached series info sheet links after organizing library files', () => {
		const client = new QueryClient()
		const seriesInfo = ['seriesById', 'series-1', 'infoSheet']
		const unrelated = ['userPreferences']
		client.setQueryData(seriesInfo, { seriesById: { metadata: { links: ['https://stump.test'] } } })
		client.setQueryData(unrelated, {})
		renderHook(() => useCoreEvent({}), {
			wrapper: ({ children }) => (
				<QueryClientProvider client={client}>{children}</QueryClientProvider>
			),
		})

		subscription.onMessage({
			readEvents: {
				__typename: 'JobOutput',
				id: 'organize-1',
				output: {
					__typename: 'LibraryFileOrganizationOutput',
					totalEpubFiles: 1,
					movedFiles: 1,
					alreadyOrganizedFiles: 0,
					skippedFiles: 0,
					conflictedFiles: 0,
					failedFiles: 0,
				},
			},
		})

		expect(client.getQueryState(seriesInfo)?.isInvalidated).toBe(true)
		expect(client.getQueryState(unrelated)?.isInvalidated).toBe(false)
	})
})
