import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useTranslation } from 'react-i18next';
import { Building2, UploadCloud, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { apiClient } from '../../lib/api';

const pharmacyRegisterSchema = z.object({
  pharmacyName: z.string().min(3, 'Pharmacy name must be at least 3 characters'),
  ownerName: z.string().min(2, 'Owner name is required'),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  address: z.string().min(10, 'Full address is required'),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  state: z.string().min(2, 'State is required'),
  licenceNumber: z.string().min(5, 'Drug Licence No (Form 20/21) is required'),
  lat: z.coerce.number().min(6).max(38),
  lng: z.coerce.number().min(68).max(98),
  agreeTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the healthcare compliance terms' }),
  }),
});

type PharmacyRegisterFormValues = z.infer<typeof pharmacyRegisterSchema>;

export const RegisterPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { register: registerAuth, updateUser } = useAuth();
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PharmacyRegisterFormValues>({
    resolver: zodResolver(pharmacyRegisterSchema as unknown as Parameters<typeof zodResolver>[0]),
    defaultValues: {
      lat: 12.9716,
      lng: 77.5946,
      state: 'Karnataka',
    },
  });

  const onSubmit = async (values: PharmacyRegisterFormValues) => {
    setSubmitError(null);
    try {
      await registerAuth({
        email: values.email,
        fullName: values.ownerName,
        role: 'PHARMACY_OWNER',
        password: values.password,
      });

      const createdPharmacy = await apiClient.post<{ id?: string }>('/pharmacies/register', {
        name: values.pharmacyName,
        kind: 'PARTNER',
        addressLine: values.address,
        pincode: values.pincode,
        district: values.state,
        state: values.state,
        phone: values.phone,
        lat: Number(values.lat),
        lng: Number(values.lng),
        drugLicenceNo: values.licenceNumber,
      });

      if (createdPharmacy?.id) {
        updateUser({ pharmacyId: createdPharmacy.id });
      }

      setIsSuccess(true);
      setTimeout(() => {
        navigate('/pharmacy/dashboard');
      }, 1500);
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to register pharmacy. Please verify details and try again.'
      );
    }
  };

  const setLocationCoordinates = () => {
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setValue('lat', parseFloat(pos.coords.latitude.toFixed(6)));
          setValue('lng', parseFloat(pos.coords.longitude.toFixed(6)));
        },
        () => {
          // ignore or keep defaults
        }
      );
    }
  };

  return (
    <main id="main-content" className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8">
        <div>
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
            <Building2 className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            {t('auth.registerTitle')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Join the national verified medicine network. Connect with nearby citizens and sync your pharmacy inventory.
          </p>
        </div>

        {submitError && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-center gap-3"
          >
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" aria-hidden="true" />
            <span className="text-sm font-medium">{submitError}</span>
          </div>
        )}

        {isSuccess && (
          <div
            role="status"
            className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 flex items-center gap-3"
          >
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold text-sm">Pharmacy Registration Submitted Successfully!</p>
              <p className="text-xs text-emerald-700">Redirecting to your pharmacy stock dashboard...</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
          {/* Pharmacy Name & Owner */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pharmacyName" className="block text-sm font-semibold text-slate-800 mb-1">
                Pharmacy Trade Name *
              </label>
              <input
                id="pharmacyName"
                type="text"
                {...register('pharmacyName')}
                placeholder="e.g. Sanjeevani Medicos"
                aria-invalid={!!errors.pharmacyName}
                aria-describedby={errors.pharmacyName ? 'pharmacyName-error' : undefined}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
              />
              {errors.pharmacyName && (
                <p id="pharmacyName-error" role="alert" className="text-xs text-red-600 mt-1">
                  {errors.pharmacyName.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="ownerName" className="block text-sm font-semibold text-slate-800 mb-1">
                Owner / Head Pharmacist Name *
              </label>
              <input
                id="ownerName"
                type="text"
                {...register('ownerName')}
                placeholder="e.g. Rajesh Kumar"
                aria-invalid={!!errors.ownerName}
                aria-describedby={errors.ownerName ? 'ownerName-error' : undefined}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
              />
              {errors.ownerName && (
                <p id="ownerName-error" role="alert" className="text-xs text-red-600 mt-1">
                  {errors.ownerName.message}
                </p>
              )}
            </div>
          </div>

          {/* Email, Phone & Password */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-slate-800 mb-1">
                Email Address *
              </label>
              <input
                id="email"
                type="email"
                {...register('email')}
                placeholder="store@example.com"
                aria-invalid={!!errors.email}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
              />
              {errors.email && (
                <p role="alert" className="text-xs text-red-600 mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-semibold text-slate-800 mb-1">
                Mobile Number *
              </label>
              <input
                id="phone"
                type="tel"
                {...register('phone')}
                placeholder="9876543210"
                aria-invalid={!!errors.phone}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
              />
              {errors.phone && (
                <p role="alert" className="text-xs text-red-600 mt-1">
                  {errors.phone.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-slate-800 mb-1">
                Create Password *
              </label>
              <input
                id="password"
                type="password"
                {...register('password')}
                placeholder="Min 8 characters"
                aria-invalid={!!errors.password}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
              />
              {errors.password && (
                <p role="alert" className="text-xs text-red-600 mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>
          </div>

          {/* Address & Pincode */}
          <div className="space-y-4">
            <div>
              <label htmlFor="address" className="block text-sm font-semibold text-slate-800 mb-1">
                Physical Store Address *
              </label>
              <input
                id="address"
                type="text"
                {...register('address')}
                placeholder="Shop number, Street, Landmark, Area"
                aria-invalid={!!errors.address}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
              />
              {errors.address && (
                <p role="alert" className="text-xs text-red-600 mt-1">
                  {errors.address.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pincode" className="block text-sm font-semibold text-slate-800 mb-1">
                  PIN Code *
                </label>
                <input
                  id="pincode"
                  type="text"
                  maxLength={6}
                  {...register('pincode')}
                  placeholder="560038"
                  aria-invalid={!!errors.pincode}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
                />
                {errors.pincode && (
                  <p role="alert" className="text-xs text-red-600 mt-1">
                    {errors.pincode.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="state" className="block text-sm font-semibold text-slate-800 mb-1">
                  State / UT *
                </label>
                <input
                  id="state"
                  type="text"
                  {...register('state')}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
                />
              </div>
            </div>
          </div>

          {/* Geolocation Pins */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">
                Map Location Coordinates
              </span>
              <button
                type="button"
                onClick={setLocationCoordinates}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 min-h-[44px] flex items-center"
              >
                Use current GPS location
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="lat" className="block text-xs text-slate-500 mb-1">
                  Latitude
                </label>
                <input
                  id="lat"
                  type="number"
                  step="any"
                  {...register('lat')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 bg-white"
                />
              </div>
              <div>
                <label htmlFor="lng" className="block text-xs text-slate-500 mb-1">
                  Longitude
                </label>
                <input
                  id="lng"
                  type="number"
                  step="any"
                  {...register('lng')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 bg-white"
                />
              </div>
            </div>
          </div>

          {/* Drug Licence & Document Upload */}
          <div className="space-y-4">
            <div>
              <label htmlFor="licenceNumber" className="block text-sm font-semibold text-slate-800 mb-1">
                Drug Licence Number (Form 20 / 21) *
              </label>
              <input
                id="licenceNumber"
                type="text"
                {...register('licenceNumber')}
                placeholder="e.g. DL-20B-184920 / 21B-184921"
                aria-invalid={!!errors.licenceNumber}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
              />
              {errors.licenceNumber && (
                <p role="alert" className="text-xs text-red-600 mt-1">
                  {errors.licenceNumber.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="licenceDoc" className="block text-sm font-semibold text-slate-800 mb-1">
                Upload Scanned Licence Certificate (PDF or Image)
              </label>
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-emerald-500 transition-colors cursor-pointer bg-slate-50/50">
                <input
                  id="licenceDoc"
                  type="file"
                  accept=".pdf,image/*"
                  onChange={(e) => setFileName(e.target.files?.[0]?.name || null)}
                  className="sr-only"
                />
                <label htmlFor="licenceDoc" className="cursor-pointer flex flex-col items-center">
                  <UploadCloud className="w-8 h-8 text-slate-400 mb-2" aria-hidden="true" />
                  <span className="text-sm font-medium text-slate-700">
                    {fileName ? fileName : 'Click to select or drag and drop licence document'}
                  </span>
                  <span className="text-xs text-slate-400 mt-1">Max file size 5MB (PDF, PNG, JPG)</span>
                </label>
              </div>
            </div>
          </div>

          {/* Terms checkbox */}
          <div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                {...register('agreeTerms')}
                className="w-5 h-5 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 mt-0.5"
              />
              <span className="text-xs sm:text-sm text-slate-600 leading-normal">
                I hereby declare that I hold a valid drug retail licence under the Drugs and Cosmetics Act, 1940 and agree to maintain truthful stock and pricing updates on MediFind.
              </span>
            </label>
            {errors.agreeTerms && (
              <p role="alert" className="text-xs text-red-600 mt-1">
                {errors.agreeTerms.message}
              </p>
            )}
          </div>

          {/* Submit */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <Link to="/login" className="text-sm font-medium text-slate-600 hover:text-emerald-700 min-h-[44px] flex items-center">
              Already registered? Sign in
            </Link>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base shadow transition-all min-h-[44px] min-w-[44px] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
            >
              <span>{isSubmitting ? t('common.loading') : 'Register Pharmacy'}</span>
            </button>
          </div>
        </form>
      </div>
    </main>
  );
};
