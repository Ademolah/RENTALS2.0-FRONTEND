import { useState, useEffect, useMemo } from 'react';
import {
  MapPin,
  Star,
  Coffee,
  ArrowUpRight,
  Loader2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getHotels } from '../api/hotel';
import { shuffleArray } from '../utils/shuffle';

const MOBILE_VERTICAL_CAP = 6;
const FALLBACK_HOTEL_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80';

export const PremiumHotelCard = ({ hotel }) => {
  const coverImage =
    hotel.images && hotel.images.length > 0 ? hotel.images[0] : FALLBACK_HOTEL_IMAGE;

  const locationString = hotel.address
    ? [hotel.address.city, hotel.address.state].filter(Boolean).join(', ')
    : 'Location unavailable';

  const conciseAmenities = Array.isArray(hotel.amenities)
    ? hotel.amenities.filter(Boolean).slice(0, 3)
    : [];

  const reviewsCount = Number(hotel.numReviews || hotel.reviewsCount || 0);
  const rating = Number(hotel.rating || 0);
  const startingPrice = Number(hotel.startingPrice || hotel.pricePerNight || 0);

  return (
    <Link to={`/hotel/${hotel._id}`} className="group block h-full">
      <article className="bg-white border border-gray-200/80 hover:border-gray-900 rounded-2xl overflow-hidden flex flex-col h-full shadow-sm hover:shadow-xl transition-all duration-300">
        {/* Media Frame: 4:3 on mobile for grid harmony, sleek 16:11 on desktop */}
        <div className="relative aspect-[4/3] sm:aspect-[16/11] overflow-hidden bg-gray-100">
          <img
            src={coverImage}
            alt={hotel.title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_HOTEL_IMAGE;
            }}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]"
          />

          <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/35 to-transparent pointer-events-none" />

          {/* Top-Left Breakfast Pill */}
          {hotel.hasBreakfast && (
            <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-white/95 backdrop-blur-md text-gray-900 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
              <Coffee className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-amber-600 shrink-0" />
              <span>Breakfast</span>
            </div>
          )}

          {/* Top-Right Frosted Rating Pill */}
          <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-gray-950/80 backdrop-blur-md text-white text-[10px] sm:text-xs font-bold border border-white/15 shadow-sm">
            <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-amber-400 fill-amber-400 shrink-0" />
            <span>{reviewsCount > 0 ? rating.toFixed(1) : 'New'}</span>
            {reviewsCount > 0 && (
              <span className="hidden sm:inline text-white/70 font-medium text-[10px]">
                ({reviewsCount})
              </span>
            )}
          </div>
        </div>

        {/* Compact Card Details */}
        <div className="p-3 sm:p-4 flex flex-col flex-grow justify-between">
          <div>
            <h3 className="text-[13px] sm:text-base font-bold text-gray-900 tracking-tight truncate group-hover:text-brand-primary transition-colors">
              {hotel.title}
            </h3>

            <div className="flex items-center text-gray-500 text-[11px] sm:text-xs font-medium mt-0.5">
              <MapPin className="w-3 h-3 mr-1 text-gray-400 shrink-0" />
              <span className="truncate">{locationString}</span>
            </div>

            {conciseAmenities.length > 0 && (
              <p className="hidden sm:block text-[11px] text-gray-400 font-medium truncate mt-2">
                {conciseAmenities.join(' · ')}
              </p>
            )}
          </div>

          {/* Single-Line Price Footer */}
          <div className="mt-2.5 pt-2.5 border-t border-gray-100 flex items-center justify-between gap-2">
            <div className="min-w-0 truncate">
              {startingPrice > 0 ? (
                <div className="flex items-baseline gap-1 truncate">
                  <span className="hidden sm:inline text-[11px] text-gray-400 font-medium">
                    From
                  </span>
                  <span className="text-[13px] sm:text-base font-extrabold text-gray-900 tracking-tight">
                    ₦{startingPrice.toLocaleString()}
                  </span>
                  <span className="text-gray-500 text-[10px] sm:text-xs font-normal">
                    / night
                  </span>
                </div>
              ) : (
                <span className="text-xs font-semibold text-gray-600">
                  View suites
                </span>
              )}
            </div>

            <span className="hidden sm:inline-flex w-7 h-7 rounded-full border border-gray-200 text-gray-700 items-center justify-center shrink-0 group-hover:bg-gray-900 group-hover:border-gray-900 group-hover:text-white transition-colors">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
};

export default function HotelListingView({ activeCityContext }) {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchHotels = async () => {
      try {
        setLoading(true);
        const response = await getHotels();
        const fetchedHotels =
          response?.data?.hotels || response?.data?.properties || response?.data || [];
        setHotels(Array.isArray(fetchedHotels) ? fetchedHotels : []);
        setError(null);
      } catch (err) {
        console.error('Failed to fetch hotels:', err);
        setError('Unable to load hotels at this time.');
      } finally {
        setLoading(false);
      }
    };
    fetchHotels();
  }, []);

  const filteredHotels = useMemo(
    () =>
      shuffleArray(
        hotels.filter(
          (hotel) => hotel.address?.state === activeCityContext && hotel.isAvailable !== false
        )
      ),
    [hotels, activeCityContext]
  );

  const mobileVerticalHotels = filteredHotels.slice(0, MOBILE_VERTICAL_CAP);
  const mobileHorizontalHotels = filteredHotels.slice(MOBILE_VERTICAL_CAP);

  return (
    <div className="w-full animate-in fade-in duration-700">
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-brand-primary mb-4" />
          <p className="text-gray-500 font-medium tracking-wide">Loading exclusive hotels...</p>
        </div>
      ) : error ? (
        <div className="text-center py-20 text-red-500 font-medium">{error}</div>
      ) : filteredHotels.length === 0 ? (
        <div className="py-20 text-center flex flex-col items-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <Star className="w-8 h-8 text-gray-300" />
          </div>
          <h3 className="text-xl font-bold text-gray-900">No hotels available</h3>
          <p className="text-gray-500 mt-2">
            We are currently expanding our exclusive portfolio in {activeCityContext}.
          </p>
        </div>
      ) : (
        <>
          <div className="sm:hidden">
            <div className="grid grid-cols-2 gap-x-3.5 gap-y-5">
              {mobileVerticalHotels.map((hotel) => (
                <PremiumHotelCard key={hotel._id} hotel={hotel} />
              ))}
            </div>

            {mobileHorizontalHotels.length > 0 && (
              <div className="mt-8 pt-6 border-t border-gray-100">
                <div className="flex items-center justify-between mb-3.5">
                  <h3 className="text-base font-bold text-gray-900 tracking-tight">
                    More hotels in {activeCityContext}
                  </h3>
                  <span className="text-xs font-semibold text-gray-400">
                    {mobileHorizontalHotels.length} more
                  </span>
                </div>

                <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                  {mobileHorizontalHotels.map((hotel) => (
                    <div key={hotel._id} className="w-[172px] shrink-0 snap-start">
                      <PremiumHotelCard hotel={hotel} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredHotels.map((hotel) => (
              <PremiumHotelCard key={hotel._id} hotel={hotel} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}