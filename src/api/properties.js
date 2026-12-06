import axios from 'axios';
import { apiClient } from './client';

const buildCleanSearchParams = (filters = {}) => {
  const searchParams = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value));
    }
  });
  return searchParams.toString();
};

export const getProperties = async (filters = {}) => {
  const hasExplicitPage =
    filters.page !== undefined && filters.page !== null && filters.page !== '';

  const effectiveFilters = {
    limit: 200,
    ...filters,
  };

  const params = buildCleanSearchParams(effectiveFilters);
  const response = await apiClient.get(`/properties?${params}`);
  const payload = response.data;

  const firstPageItems = payload?.data?.properties;
  const totalCount = Number(payload?.totalCount ?? 0);

  if (
    !hasExplicitPage &&
    Array.isArray(firstPageItems) &&
    firstPageItems.length > 0 &&
    totalCount > firstPageItems.length
  ) {
    const serverPageSize = firstPageItems.length;
    const totalPages = Math.ceil(totalCount / serverPageSize);
    const remainingRequests = [];

    for (let page = 2; page <= totalPages; page += 1) {
      const pageParams = buildCleanSearchParams({
        ...effectiveFilters,
        page,
        limit: serverPageSize,
      });
      remainingRequests.push(apiClient.get(`/properties?${pageParams}`));
    }

    const remainingResponses = await Promise.allSettled(remainingRequests);
    const seenIds = new Set(firstPageItems.map((item) => item?._id).filter(Boolean));
    const mergedProperties = [...firstPageItems];

    for (const result of remainingResponses) {
      if (result.status === 'fulfilled') {
        const pageItems = result.value?.data?.data?.properties || [];
        for (const item of pageItems) {
          if (item?._id && !seenIds.has(item._id)) {
            seenIds.add(item._id);
            mergedProperties.push(item);
          }
        }
      }
    }

    return {
      ...payload,
      results: mergedProperties.length,
      data: {
        ...payload.data,
        properties: mergedProperties,
      },
    };
  }

  return payload;
};

export const getPropertyById = async (id) => {
  const response = await apiClient.get(`/properties/${id}`);
  return response.data;
};

export const updateProperty = async (id, updateData) => {
  const token = localStorage.getItem('rentals_token');
  const baseURL = import.meta.env.VITE_API_URL;
  
  const response = await axios.patch(`${baseURL}/properties/${id}`, updateData, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
};

// --- NEW AVAILABILITY CHECK ---
export const checkPropertyAvailability = async (id, dates) => {
  const response = await apiClient.post(`/properties/${id}/availability`, dates);
  return response.data;
};

export const createProperty = async (formData) => {
  const token = localStorage.getItem('rentals_token');

  const baseURL = import.meta.env.VITE_API_URL;

  const response = await axios.post(`${baseURL}/properties`, formData, {
    headers: {
      Authorization: `Bearer ${token}`
    },
  });
  return response.data;
};

export const confirmPropertyCheckIn = async (reservationId) => {
  const response = await apiClient.patch(`/reservations/${reservationId}/confirm-checkin`);
  return response.data;
};

export const getLandlordPropertyBookings = async () => {
  const response = await apiClient.get('/properties/landlord-bookings');
  return response.data;
};

export const deleteProperty = async (id) => {
  const token = localStorage.getItem('rentals_token');
  const response = await apiClient.delete(`/properties/${id}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
};

export const logPropertyWhatsappIntent = async (intentData) => {
  const token = localStorage.getItem('rentals_token');
  return apiClient.post(`/properties/whatsapp-intent`, intentData, {
    headers: { Authorization: `Bearer ${token}` }
  });
};

export const getLandlordProperties = async () => {
  const response = await apiClient.get('/properties/landlord/portfolio');
  return response.data;
};