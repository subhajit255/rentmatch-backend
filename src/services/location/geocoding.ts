import { Client } from '@googlemaps/google-maps-services-js';

const client = new Client({});

export async function getCoordinatesFromAddress(address: string): Promise<{ lat: number; lng: number }> {
	try {
		const response = await client.geocode({
			params: {
				address,
				key: process.env.GOOGLE_MAPS_API_KEY!
			}
		});

		if (response.data.status !== 'OK' || response.data.results.length === 0) {
			throw new Error(`Geocoding failed: ${response.data.status}`);
		}

		const { lat, lng } = response.data.results[0].geometry.location;
		return { lat, lng };
	} catch (error) {
		console.error('Geocoding error:', error);
		throw new Error('Unable to geocode address');
	}
}