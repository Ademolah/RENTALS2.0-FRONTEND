import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Heart, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toggleFavoriteApi } from '../api/user';

export default function PropertyCard({ property }) {
  const { user, setShowAuthModal } = useAuth();
  
  // Check if the current user has this property in their favorites array
  const initialFavorited = user?.favoriteProperties?.includes(property.id || property._id) || false;
  const [isFavorited, setIsFavorited] = useState(initialFavorited);
  
  // Elegant local toast state
  const [toast, setToast] = useState({ visible: false, message: '' });

  const showToast = (message) => {
    setToast({ visible: true, message });
    setTimeout(() => setToast({ visible: false, message: '' }), 2500);
  };

  const handleHeartClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    // 1. Unauthenticated Intercept
    if (!user) {
      showToast("Kindly log in to add this to your saved stays.");
      setTimeout(() => {
        if (setShowAuthModal) setShowAuthModal(true); 
      }, 2800);
      return;
    }

    // 2. Role Intercept 
    if (user.role !== 'USER') {
      showToast("Only guest accounts can save properties.");
      return;
    }

    // 3. Optimistic UI Toggle 
    const previousState = isFavorited;
    setIsFavorited(!previousState);

    try {
      // 4. Background API Call
      await toggleFavoriteApi(property.id || property._id);
    } catch (error) {
      setIsFavorited(previousState);
      showToast("Failed to update saved stays. Please try again.");
    }
  };  

  return (
    <>
      <Link to={`/property/${property.id || property._id}`} className="group cursor-pointer flex flex-col gap-2 sm:gap-3">
        {/* Image Container */}
        <div className="relative aspect-[4/3] sm:aspect-[20/19] overflow-hidden rounded-2xl sm:rounded-xl bg-gray-200">
          <img 
            src={property.image || property.images?.[0]} 
            alt={property.title} 
            loading="lazy"
            className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105"
          />
          
          {/* Top Badges overlay */}
          <div className="absolute top-2.5 sm:top-3 w-full px-2.5 sm:px-3 flex justify-between items-start">
            <div className="flex flex-col gap-1.5">
              {/* 'R' Verified Badge */}
              {(property.isRentalVerified ?? true) && (
                <div className="bg-white/95 backdrop-blur-sm shadow-sm px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md flex items-center space-x-1">
                  <span className="text-brand-primary font-bold text-xs sm:text-sm leading-none">R</span>
                  <span className="text-[9px] sm:text-[10px] font-bold text-gray-800 uppercase tracking-wider">Verified</span>
                </div>
              )}
            </div>

            {/* Favorite Button */}
            <button 
              type="button"
              onClick={handleHeartClick}
              className="text-white hover:scale-110 transition-transform drop-shadow-md z-10 p-0.5"
            >
              <Heart 
                className={`w-5 h-5 sm:w-6 sm:h-6 transition-colors duration-300 ${
                  isFavorited 
                    ? "fill-brand-primary stroke-brand-primary" 
                    : "fill-black/25 stroke-white stroke-[1.5]"
                }`} 
              />
            </button>
          </div>
        </div>

        {/* Property Details */}
        <div className="flex flex-col text-brand-dark px-0.5 sm:px-0">
          <div className="flex justify-between items-start gap-1.5">
            <h3 className="font-semibold text-[13px] sm:text-[15px] leading-snug truncate">
              {property.title}
            </h3>
            
            {/* Dynamic Rating Check */}
            {property.numReviews > 0 ? (
              <div className="flex items-center space-x-0.5 sm:space-x-1 shrink-0 pt-0.5 sm:pt-0">
                <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-gray-900 text-gray-900" />
                <span className="text-xs sm:text-sm font-medium">{(property.rating || 0).toFixed(1)}</span>
              </div>
            ) : (
              <div className="flex items-center space-x-0.5 sm:space-x-1 shrink-0 pt-0.5 sm:pt-0">
                <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-gray-400 fill-gray-400/20" />
                <span className="text-xs sm:text-sm font-medium text-gray-500">New</span>
              </div>
            )}
          </div>
          <p className="text-gray-500 text-xs sm:text-sm truncate mt-0.5">
            {property.location || `${property.address?.city}, ${property.address?.state}`}
          </p>
          <div className="mt-1 flex items-baseline space-x-1">
            <span className="font-bold sm:font-semibold text-[13px] sm:text-base">
              ₦{Number(property.price || property.pricePerNight || 0).toLocaleString()}
            </span>
            <span className="text-gray-500 sm:text-gray-800 text-xs sm:text-sm">night</span>
          </div>
        </div>
      </Link>

      {/* Global Fixed Toast for Unauthenticated Users */}
      {toast.visible && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-top-4 fade-in duration-300">
          <div className="bg-gray-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center space-x-3 font-medium text-sm tracking-wide whitespace-nowrap">
            <AlertCircle className="w-5 h-5 text-brand-primary" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </>
  );
}