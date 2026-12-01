import { useState, useEffect } from 'react';
import { 
  MapPin, Star, Coffee, Wifi, ChevronRight, Clock, 
  Droplets, Bed, Utensils, Car, CheckCircle2, Wine, Loader2, Users, Leaf
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getHotels } from '../api/hotel'; 

const MOBILE_VERTICAL_CAP = 6;

const getAmenityIcon = (amenity) => {
  if (!amenity) return CheckCircle2;
  const name = amenity.toLowerCase();
  if (name.includes('wifi') || name.includes('internet')) return Wifi;
  if (name.includes('pool') || name.includes('swim')) return Droplets;
  if (name.includes('bed') || name.includes('room') || name.includes('suite')) return Bed;
  if (name.includes('food') || name.includes('restaurant') || name.includes('dining')) return Utensils;
  if (name.includes('bar') || name.includes('lounge')) return Wine;
  if (name.includes('park') || name.includes('valet') || name.includes('garage')) return Car;
  if (name.includes('spa') || name.includes('massage')) return Leaf;
  if (name.includes('gym') || name.includes('fitness')) return Users;
  return CheckCircle2; 
};

const PremiumHotelCard = ({ hotel }) => {
  const coverImage = hotel.images && hotel.images.length > 0
    ? hotel.images[0]
    : 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80';
  const locationString = hotel.address ? `${hotel.address.city}, ${hotel.address.state}` : 'Location unavailable';
  const displayAmenities = hotel.amenities ? hotel.amenities.slice(0, 3) : [];
  
  const reviewsCount = hotel.numReviews || hotel.reviewsCount || 0;
  const rating = hotel.rating || 0;

  const getRatingText = (val) => {
    if (val >= 4.5) return 'Superb';
    if (val >= 4.0) return 'Very Good';
    if (val >= 3.0) return 'Good';
    return 'Fair';
  };

  const mockUrgencies = [
    "Only 2 rooms left on our site",
    "Booked 4 times in the last 24 hours",
    "High demand - 6 looking right now",
    "Last booked 1 hour ago",
    null 
  ];
  const charCode = hotel._id ? hotel._id.charCodeAt(hotel._id.length - 1) : 0;
  const displayUrgency = hotel.urgency || mockUrgencies[charCode % mockUrgencies.length];

  return (
    <Link to={`/hotel/${hotel._id}`} className="group block h-full">
      <div className="bg-white border border-gray-200/90 sm:border-gray-200 hover:border-gray-900 transition-colors duration-300 overflow-hidden relative flex flex-col h-full rounded-2xl shadow-sm hover:shadow-xl">
        
        {/* Image Hero */}
        <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
          <img 
            src={coverImage} 
            alt={hotel.title} 
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]"
          />
          
          {/* Rating Badge (compact pill on mobile, full score block on desktop) */}
          <div className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 flex items-center space-x-2">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-white font-bold text-sm drop-shadow-md">
                {reviewsCount > 0 ? getRatingText(rating) : 'New Listing'}
              </span>
              <span className="text-white text-[10px] font-medium drop-shadow-md">
                {reviewsCount} review{reviewsCount !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="bg-brand-primary text-white font-extrabold sm:font-black text-[11px] sm:text-lg px-2 py-0.5 sm:px-2.5 sm:py-1.5 rounded-lg sm:rounded-t-xl sm:rounded-bl-xl sm:rounded-br-sm shadow-md sm:shadow-lg">
              {reviewsCount > 0 ? rating.toFixed(1) : 'New'}
            </div>
          </div>
        </div>

        {/* Card Content */}
        <div className="p-3 sm:p-5 flex flex-col flex-grow justify-between">
          <div>
            <div className="flex justify-between items-start mb-0.5 sm:mb-1">
              <h3 className="text-[13px] sm:text-xl font-bold sm:font-black text-gray-900 tracking-tight group-hover:text-brand-primary transition-colors truncate">
                {hotel.title}
              </h3>
            </div>
            
            <div className="flex items-center text-gray-500 text-[11px] sm:text-xs font-medium mb-2 sm:mb-4">
              <MapPin className="hidden sm:block w-3.5 h-3.5 mr-1 shrink-0" />
              <span className="sm:underline decoration-gray-300 underline-offset-2 truncate">{locationString}</span>
            </div>

            {/* Mobile-only compact breakfast perk */}
            {hotel.hasBreakfast && (
              <p className="sm:hidden text-[10px] font-semibold text-emerald-700 truncate mb-1">
                Free breakfast included
              </p>
            )}

            {/* Desktop Amenity Pills */}
            <div className="hidden sm:flex flex-wrap gap-2 mb-4">
              {displayAmenities.map((amenity, idx) => {
                const Icon = getAmenityIcon(amenity);
                return (
                  <span key={idx} className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider text-gray-600 bg-gray-50 border border-gray-200 px-2 py-1 rounded-md">
                    <Icon className="w-3 h-3 mr-1.5" /> {amenity}
                  </span>
                );
              })}
              {hotel.hasBreakfast && displayAmenities.length <= 3 && (
                <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider text-green-700 bg-green-50 border border-green-200 px-2 py-1 rounded-md">
                  <Coffee className="w-3 h-3 mr-1.5" /> Breakfast
                </span>
              )}
            </div>
          </div>

          <div className="mt-2 pt-2 sm:mt-4 sm:pt-4 border-t border-gray-100 flex flex-col">
            <div className="hidden sm:block min-h-[20px] mb-2">
              {displayUrgency && (
                <div className="flex items-center text-[#D32F2F] text-xs font-bold animate-in fade-in duration-500">
                  <Clock className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                  <span className="truncate">{displayUrgency}</span>
                </div>
              )}
            </div>
            
            <div className="flex justify-between items-end">
              <div className="flex flex-col">
                <span className="text-[9px] sm:text-[10px] font-bold text-gray-400 uppercase tracking-wider sm:tracking-widest">
                  From
                </span>
                <div className="flex items-baseline space-x-1">
                  <span className="text-[13px] sm:text-2xl font-extrabold sm:font-black text-gray-900">
                    ₦{hotel.startingPrice?.toLocaleString()}
                  </span>
                  <span className="text-gray-500 text-[11px] sm:text-xs font-medium">/ night</span>
                </div>
              </div>
              
              <div className="hidden sm:flex bg-gray-900 text-white p-2.5 rounded-xl group-hover:bg-brand-primary transition-colors">
                <ChevronRight className="w-5 h-5" />
              </div>
            </div>
          </div>
          
        </div>
      </div>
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
        const fetchedHotels = response?.data?.hotels || response?.data?.properties || response?.data || [];
        setHotels(Array.isArray(fetchedHotels) ? fetchedHotels : []);
        setError(null);
      } catch (err) {
        console.error("Failed to fetch hotels:", err);
        setError("Unable to load hotels at this time.");
      } finally {
        setLoading(false);
      }
    };
    fetchHotels();
  }, []);

  const filteredHotels = hotels.filter(
    hotel => hotel.address?.state === activeCityContext && hotel.isAvailable !== false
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
          <p className="text-gray-500 mt-2">We are currently expanding our exclusive portfolio in {activeCityContext}.</p>
        </div>
      ) : (
        <>
          {/* Mobile Layout: Capped at 6 compact cards vertically, remainder in horizontal snap shelf */}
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

          {/* Desktop & Tablet Grid */}
          <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 lg:gap-8">
            {filteredHotels.map((hotel) => (
              <PremiumHotelCard key={hotel._id} hotel={hotel} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}