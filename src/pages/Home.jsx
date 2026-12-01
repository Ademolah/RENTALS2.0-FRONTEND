import { useState, useEffect } from 'react';
import PropertyCard from '../components/PropertyCard';
import CarCard from '../components/CarCard'; 
import HotelListingView from '../components/HotelCard'; 
import VipListingView from '../components/VipListingView';
import FeaturedExperiencesCarousel from '../components/FeaturedExperiencesCarousel';
import { getProperties } from '../api/properties';
import { getCars } from '../api/car'; 
import { Loader2, Search } from 'lucide-react';
import FloatingPriceTag from '../components/FloatingPriceTag';
import CitySwitcher from '../components/CitySwitcher';
import { parseBookedRanges, rangeOverlapsBooking } from '../utils/availability';

const MOBILE_VERTICAL_CAP = 6;

const mapPropertyCardProps = (item, activeCityContext) => ({
  id: item._id,
  title: item.title,
  location: item.address?.city && item.address?.state
    ? `${item.address.city}, ${item.address.state}`
    : item.address?.city || item.address?.state || `${activeCityContext}, Nigeria`,
  price: Number(item.pricePerNight || item.price || 0),
  rating: item.rating || 0,
  numReviews: item.numReviews || 0,
  dates: "Available Now",
  isRentalVerified: item.isVerified ?? true,
  isAvailable: item.isAvailable,
  images: item.images,
  image: item.images && item.images.length > 0
    ? item.images[0]
    : "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80"
});

export default function Home({
  searchFilters = {},
  activeCategory = 'SHORTLET',
  activeCityContext = 'Lagos',
  onCityChange
}) {
  const [listings, setListings] = useState([]);
  const [fallbackListings, setFallbackListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const searchTerm = (searchFilters.location || '').toLowerCase().trim();

  useEffect(() => {
    async function fetchListings() {
      const normalizedCategory = activeCategory.toLowerCase();
      
      // Hotel & VIP handle their own state internally
      if (normalizedCategory === 'hotel' || normalizedCategory === 'vip reservation' || normalizedCategory === 'vip') {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        let responseData;
        
        if (normalizedCategory === 'car') {
          responseData = await getCars(); 
        } else {
          responseData = await getProperties({ category: activeCategory });
        }
        
        let results = Array.isArray(responseData)
          ? responseData
          : responseData?.data?.properties || responseData?.data?.cars || responseData?.properties || responseData?.cars || (Array.isArray(responseData?.data) ? responseData.data : []);

        results = results.filter(item => item.isAvailable !== false);

        // --- CITY CONTEXT ENFORCEMENT ---
        const targetCity = activeCityContext.toLowerCase().trim();

        if (normalizedCategory !== 'car') {
          results = results.filter(item => {
            const city = (item.address?.city || item.location?.city || '').toLowerCase();
            const state = (item.address?.state || item.location?.state || '').toLowerCase();
            const street = (item.address?.street || item.location?.street || '').toLowerCase();

            return (city && (city.includes(targetCity) || targetCity.includes(city))) ||
                   (state && (state.includes(targetCity) || targetCity.includes(state))) ||
                   street.includes(targetCity);
          });
        } else {
          results = results.filter(item => {
            const city = (item.location?.city || '').toLowerCase();
            const state = (item.location?.state || '').toLowerCase();
            if (!city && !state) return targetCity === 'lagos';
            return city.includes(targetCity) || state.includes(targetCity);
          });
        }

        // Guest Capacity Filter
        if (normalizedCategory !== 'car') {
          const requestedGuests = (Number(searchFilters.adults) || 0) + (Number(searchFilters.children) || 0);
          if (requestedGuests > 0) {
            results = results.filter(prop => (prop.maxGuests || prop.capacity?.guests || 1) >= requestedGuests);
          }
        }

        // Date Availability Filter
        const requestedStart = searchFilters.checkIn || searchFilters.pickupDate;
        const requestedEnd = searchFilters.checkOut || searchFilters.dropoffDate;

        if (requestedStart && requestedEnd && Array.isArray(results)) {
          const reqStart = new Date(requestedStart);
          const reqEnd = new Date(requestedEnd);

          results = results.filter(item => {
            const bookedRanges = parseBookedRanges(item);
            if (bookedRanges.length === 0) return true;
            return !rangeOverlapsBooking(reqStart, reqEnd, bookedRanges);
          });
        }

        setFallbackListings(results);

        // --- SEARCH BAR SPECIFIC FILTER ---
        const searchStr = (searchFilters.location || '').toLowerCase().trim();
        let finalResults = results;
        if (searchStr) {
          finalResults = results.filter(item => {
            const city = (item.address?.city || item.location?.city || '').toLowerCase();
            const state = (item.address?.state || item.location?.state || '').toLowerCase();
            const street = (item.address?.street || item.location?.street || '').toLowerCase();
            const title = (item.title || item.make || item.carModel || '').toLowerCase();

            return city.includes(searchStr) || searchStr.includes(city) ||
                   state.includes(searchStr) || searchStr.includes(state) ||
                   street.includes(searchStr) || title.includes(searchStr);
          });
        }

        setListings(finalResults);
      } catch (err) {
        console.error("Failed to load listings:", err);
        setListings([]);
        setFallbackListings([]);
      } finally {
        setLoading(false);
      }
    }

    fetchListings();
  }, [activeCategory, activeCityContext, JSON.stringify(searchFilters)]);

  const isHotel = activeCategory.toLowerCase() === 'hotel';
  const isVip = activeCategory.toLowerCase() === 'vip' || activeCategory.toLowerCase() === 'vip reservation';
  const isCar = activeCategory.toLowerCase() === 'car';
  const isDefaultShortletView = activeCategory.toLowerCase() === 'shortlet';
  const hasActiveSearch = Boolean(
    searchTerm ||
    searchFilters.checkIn ||
    searchFilters.checkOut ||
    Number(searchFilters.adults) > 0 ||
    Number(searchFilters.children) > 0
  );

  const displayedListings = listings.length === 0 ? fallbackListings : listings;
  const mobileVerticalListings = displayedListings.slice(0, MOBILE_VERTICAL_CAP);
  const mobileHorizontalListings = displayedListings.slice(MOBILE_VERTICAL_CAP);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <CitySwitcher activeCity={activeCityContext} onChange={onCityChange} />

      {/* Top Horizontal Showcase on Default Homepage */}
      {isDefaultShortletView && !hasActiveSearch && (
        <FeaturedExperiencesCarousel activeCityContext={activeCityContext} />
      )}

      {/* Hotel View */}
      {isHotel ? (
        <HotelListingView activeCityContext={activeCityContext} searchFilters={searchFilters} />
      ) : isVip ? (
        <VipListingView 
          defaultLocation={searchFilters.location || activeCityContext} 
          defaultService={searchFilters.serviceType}
          defaultDate={searchFilters.date || searchFilters.checkIn}
        />
      ) : loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Loader2 className="w-10 h-10 animate-spin text-brand-primary mb-2" />
          <p className="text-sm font-medium">Finding available listings...</p>
        </div>
      ) : listings.length === 0 && (!searchTerm || fallbackListings.length === 0) ? (
        <div className="flex flex-col items-center justify-center py-20 text-center animate-in fade-in duration-300">
          <div className="bg-gray-50 p-6 rounded-full mb-4">
            <Search className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-xl font-bold text-gray-900">No exact matches found</h3>
          <p className="text-gray-500 text-sm mt-2 mb-8 max-w-sm mx-auto leading-relaxed">
            We couldn't find any listings matching your search criteria in {activeCityContext}.
          </p>
        </div>
      ) : (
        <>
          {isDefaultShortletView && !hasActiveSearch && (
            <div className="flex items-center justify-between mb-4 sm:mb-5">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight">
                Shortlets in {activeCityContext}
              </h2>
            </div>
          )}

          {isCar && (
            <div className="mb-10 text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
              <h2 className="text-3xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-brand-primary to-blue-600 mb-4 tracking-tight">
                Save More, Travel More.
              </h2>
              <p className="text-gray-500 text-lg font-medium max-w-2xl mx-auto">
                Get affordable, premium car rentals for your trips and city tours.
              </p>
            </div>
          )}

          {listings.length === 0 && (
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-4 mb-8 animate-in fade-in duration-300">
              <Search className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="text-sm font-medium leading-relaxed">
                "{searchFilters.location}" isn't available right now. Here's what's available in {activeCityContext} instead:
              </p>
            </div>
          )}

          {isCar ? (
            <>
              {/* Mobile Layout: Capped at 6 compact cards vertically, remainder in horizontal snap shelf */}
              <div className="sm:hidden">
                <div className="grid grid-cols-2 gap-x-3.5 gap-y-6">
                  {mobileVerticalListings.map((item) => (
                    <CarCard key={item._id} car={item} />
                  ))}
                </div>

                {mobileHorizontalListings.length > 0 && (
                  <div className="mt-8 pt-6 border-t border-gray-100">
                    <div className="flex items-center justify-between mb-3.5">
                      <h3 className="text-base font-bold text-gray-900 tracking-tight">
                        More rides in {activeCityContext}
                      </h3>
                      <span className="text-xs font-semibold text-gray-400">
                        {mobileHorizontalListings.length} more
                      </span>
                    </div>

                    <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                      {mobileHorizontalListings.map((item) => (
                        <div key={item._id} className="w-[172px] shrink-0 snap-start">
                          <CarCard car={item} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Desktop & Tablet Grid */}
              <div className="hidden sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 gap-y-10">
                {displayedListings.map((item) => (
                  <CarCard key={item._id} car={item} />
                ))}
              </div>
            </>
          ) : (
            <>
              {/* Mobile Layout: Capped at 6 compact cards vertically, remainder in horizontal snap shelf */}
              <div className="sm:hidden">
                <div className="grid grid-cols-2 gap-x-3.5 gap-y-6">
                  {mobileVerticalListings.map((item) => (
                    <PropertyCard
                      key={item._id}
                      property={mapPropertyCardProps(item, activeCityContext)}
                    />
                  ))}
                </div>

                {mobileHorizontalListings.length > 0 && (
                  <div className="mt-8 pt-6 border-t border-gray-100">
                    <div className="flex items-center justify-between mb-3.5">
                      <h3 className="text-base font-bold text-gray-900 tracking-tight">
                        More stays in {activeCityContext}
                      </h3>
                      <span className="text-xs font-semibold text-gray-400">
                        {mobileHorizontalListings.length} more
                      </span>
                    </div>

                    <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                      {mobileHorizontalListings.map((item) => (
                        <div key={item._id} className="w-[172px] shrink-0 snap-start">
                          <PropertyCard
                            property={mapPropertyCardProps(item, activeCityContext)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Desktop & Tablet Grid */}
              <div className="hidden sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 gap-y-10">
                {displayedListings.map((item) => (
                  <PropertyCard
                    key={item._id}
                    property={mapPropertyCardProps(item, activeCityContext)}
                  />
                ))}
              </div>
            </>
          )}
          <FloatingPriceTag />
        </>
      )}
    </main>
  );
}