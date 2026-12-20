/**
 * The booking API, grouped by resource, called with plain camelCase options. Only hooks import from here;
 * a new endpoint goes in its resource file (add a line below for a new resource).
 */
import { auth } from './auth';
import { places } from './places';
import { referrals } from './referrals';
import { bookings } from './bookings';
import { location } from './location';
import { adminPlaces } from './admin/places';
import { adminReferrals } from './admin/referrals';
import { adminBookings } from './admin/bookings';
import { adminAccounts } from './admin/accounts';
import { clinic } from './clinic';

export const api = {
  auth,
  places,
  referrals,
  bookings,
  location,
  clinic,
  admin: { places: adminPlaces, referrals: adminReferrals, bookings: adminBookings, accounts: adminAccounts },
};

export {
  ApiError,
  session,
  request,
  apiUrl,
  isUnauthorized,
  isForbidden,
  isRateLimitError,
  isNotFoundError,
  isInvalidInputError,
} from './client';
