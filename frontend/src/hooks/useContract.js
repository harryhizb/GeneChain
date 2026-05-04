import { useState, useCallback } from "react";
import toast from "react-hot-toast";
import {
  getAllEdits, getEditDetails, getUserEdits, getTotalRegistrations,
  getPendingRequests, getAllLicenseRequests, getMyLicensedEdits,
  registerEdit, requestLicense, approveLicense, rejectLicense,
  deactivateEdit, isLicensed, getRegistrationEvents,
} from "../utils/contract.js";

export function useContract() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const call = useCallback(async (fn, ...args) => {
    setLoading(true);
    setError(null);
    try {
      return await fn(...args);
    } catch (err) {
      const msg = err.message || "Contract call failed";
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading, error,
    getAllEdits: (...a) => call(getAllEdits, ...a),
    getEditDetails: (...a) => call(getEditDetails, ...a),
    getUserEdits: (...a) => call(getUserEdits, ...a),
    getTotalRegistrations: (...a) => call(getTotalRegistrations, ...a),
    getPendingRequests: (...a) => call(getPendingRequests, ...a),
    getAllLicenseRequests: (...a) => call(getAllLicenseRequests, ...a),
    getMyLicensedEdits: (...a) => call(getMyLicensedEdits, ...a),
    isLicensed: (...a) => call(isLicensed, ...a),
    getRegistrationEvents: (...a) => call(getRegistrationEvents, ...a),
    registerEdit: (...a) => call(registerEdit, ...a),
    requestLicense: (...a) => call(requestLicense, ...a),
    approveLicense: (...a) => call(approveLicense, ...a),
    rejectLicense: (...a) => call(rejectLicense, ...a),
    deactivateEdit: (...a) => call(deactivateEdit, ...a),
  };
}

export default useContract;
