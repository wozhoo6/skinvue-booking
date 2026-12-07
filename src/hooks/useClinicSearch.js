import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { detectApproxLocation, placeLabel } from '../lib/ipLocation';
import { mergeById, pageOptions, readPage } from '../utils/paging';
import { setSearchLocation } from '../utils/referralTracking';

const GPS_RADIUS_KM = 25;
const APPROX_RADIUS_KM = 40; // an IP only gives a city-level guess, so search wider
const APPROX_WIDER_RADIUS_KM = 100;

/**
 * The referral page's clinic search: typed, GPS and automatic IP-based searches, plus "show more".
 * On mount it shows clinics near the visitor's IP guess unless they have searched already,
 * and stays quiet if that finds nothing (`noClinicsNear` then holds the place name).
 */
export function useClinicSearch() {
  const latest = useRef(0); // a reply from an older search is ignored
  const fetchPageRef = useRef(null); // fetches page N of the search on screen, for "show more"
  const userSearched = useRef(false); // the visitor's own search always beats the IP guess
  const detectStarted = useRef(false);

  const [clinics, setClinics] = useState([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [label, setLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const [approxLocation, setApproxLocation] = useState(null);
  const [noClinicsNear, setNoClinicsNear] = useState(null);

  const nearbyPage = (lat, lng, radiusKm) => (offset) =>
    api.places.nearby({ lat, lng, radiusKm, ...pageOptions(offset) });

  const showPage = (page) => {
    setClinics(page.clinics);
    setTotal(page.total);
    setHasMore(page.hasMore);
  };

  const begin = (nextLabel) => {
    setLoading(true);
    setError(null);
    setHasSearched(true);
    setLabel(nextLabel);
    setLoadingMore(false);
    setMoreError(false);
  };

  const run = (fetchPage, nextLabel) => {
    const id = ++latest.current;
    fetchPageRef.current = fetchPage;
    begin(nextLabel);

    fetchPage(0)
      .then((data) => {
        if (id === latest.current) showPage(readPage(data));
      })
      .catch((err) => {
        if (id !== latest.current) return;
        setClinics([]);
        setTotal(0);
        setHasMore(false);
        setError(err);
      })
      .finally(() => {
        if (id === latest.current) setLoading(false);
      });
  };

  const takeOver = () => {
    userSearched.current = true;
    setApproxLocation(null);
    setNoClinicsNear(null);
  };

  const searchText = (query) => {
    const trimmed = (query || '').trim();
    if (!trimmed) return;
    takeOver();
    setSearchLocation(trimmed);
    run((offset) => api.places.search({ location: trimmed, ...pageOptions(offset) }), `Results for “${trimmed}”`);
  };

  const searchNearby = ({ lat, lng }) => {
    takeOver();
    setSearchLocation(null);
    run(nearbyPage(lat, lng, GPS_RADIUS_KM), 'Near Your Location');
  };

  /** Adds the next page under the clinics shown; a failure keeps them and offers a retry. */
  const loadMore = () => {
    const fetchPage = fetchPageRef.current;
    if (!fetchPage || loadingMore || loading) return;

    const id = latest.current;
    setLoadingMore(true);
    setMoreError(false);

    fetchPage(clinics.length)
      .then((data) => {
        if (id !== latest.current) return;
        const page = readPage(data);
        setClinics((current) => mergeById(current, page.clinics));
        setTotal(page.total);
        setHasMore(page.hasMore);
      })
      .catch(() => {
        if (id === latest.current) setMoreError(true);
      })
      .finally(() => {
        if (id === latest.current) setLoadingMore(false);
      });
  };

  const searchApprox = async (place) => {
    const placeName = placeLabel(place);
    const id = ++latest.current;
    const isCurrent = () => id === latest.current;
    const backToStart = () => {
      setHasSearched(false);
      setLabel('');
      setTotal(0);
      setHasMore(false);
    };

    begin(`Near ${placeName}`);

    try {
      let radiusKm = APPROX_RADIUS_KM;
      let fetchPage = nearbyPage(place.lat, place.lng, radiusKm);
      let page = readPage(await fetchPage(0));
      if (page.clinics.length === 0) {
        radiusKm = APPROX_WIDER_RADIUS_KM;
        fetchPage = nearbyPage(place.lat, place.lng, radiusKm);
        page = readPage(await fetchPage(0));
      }
      if (!isCurrent()) return;

      if (page.clinics.length === 0) {
        backToStart();
        setNoClinicsNear(placeName);
        return;
      }
      fetchPageRef.current = fetchPage; // "show more" keeps the radius that found these clinics
      setSearchLocation('ip_location');
      showPage(page);
      setLabel(radiusKm === APPROX_WIDER_RADIUS_KM ? `Near ${placeName} (wider area)` : `Near ${placeName}`);
      setApproxLocation(place);
    } catch {
      if (isCurrent()) backToStart();
    } finally {
      if (isCurrent()) setLoading(false);
    }
  };

  useEffect(() => {
    if (detectStarted.current) return; // also covers StrictMode's double effect run
    detectStarted.current = true;
    detectApproxLocation().then((place) => {
      if (place && !userSearched.current) searchApprox(place);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    clinics,
    total,
    hasMore,
    hasSearched,
    label,
    loading,
    error,
    loadingMore,
    moreError,
    approxLocation,
    noClinicsNear,
    searchText,
    searchNearby,
    loadMore,
  };
}
