import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Info,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { SUPPORT_EMAIL, SUPPORT_PHONE } from '../data/defaults';
import { useLanguage } from '../i18n/LanguageContext';
import {
  APP_VERSION,
  checkForAppUpdate,
  subscribeToAppUpdateAvailable,
} from '../utils/pwaUpdater';

interface LegalInfoPageProps {
  page: 'privacy' | 'about';
  userName?: string;
  onBack: () => void;
  onOpenPrivacy?: () => void;
  onClearAllLocalData: () => void;
}

export const LegalInfoPage: React.FC<LegalInfoPageProps> = ({
  page,
  userName,
  onBack,
  onOpenPrivacy,
  onClearAllLocalData,
}) => {
  const { lang, t } = useLanguage();
  const isEn = lang === 'en';
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  // Private feedback state (never displayed publicly in the app)
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  // PWA App Update state
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateStatusMsg, setUpdateStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    return subscribeToAppUpdateAvailable(() => {
      setUpdateAvailable(true);
    });
  }, []);

  const privacyUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname.replace(/\/+$/, '')}/?page=privacy`
      : '';

  const trimmedFeedback = feedbackText.trim();
  const feedbackBodyText = trimmedFeedback
    ? `नमस्ते शिव शक्ति जप टीम,\n\nभक्त का नाम: ${userName || 'भक्त'}\nसुझाव / फीडबैक (गोपनीय):\n${trimmedFeedback}`
    : '';
  const whatsappFeedbackHref = `https://wa.me/91${SUPPORT_PHONE}?text=${encodeURIComponent(feedbackBodyText)}`;
  const mailtoFeedbackHref = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('शिव शक्ति जप - गोपनीय सुझाव (Private Feedback)')}&body=${encodeURIComponent(feedbackBodyText)}`;

  const handleFeedbackClick = (e: React.MouseEvent<HTMLAnchorElement>, channel: 'whatsapp' | 'email') => {
    if (!trimmedFeedback) {
      e.preventDefault();
      setFeedbackNotice(
        isEn
          ? 'Please write your suggestion in the box first.'
          : 'कृपया पहले नीचे बॉक्स में अपना सुझाव लिखें।'
      );
      return;
    }
    setFeedbackNotice(
      channel === 'whatsapp'
        ? isEn
          ? 'Opening WhatsApp to send your private feedback directly to the developer.'
          : 'आपका गोपनीय सुझाव सीधे डेवलपर के WhatsApp पर भेजने के लिए खुल रहा है।'
        : isEn
          ? 'Opening Email app to send your private feedback directly to the developer.'
          : 'आपका गोपनीय सुझाव सीधे डेवलपर के Email पर भेजने के लिए खुल रहा है।'
    );
    window.setTimeout(() => setFeedbackText(''), 600);
  };

  const handleCheckForUpdate = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    setUpdateStatusMsg(
      isEn ? 'Checking online for the latest update...' : 'ऑनलाइन नए अपडेट की जाँच हो रही है...'
    );
    try {
      const result = await checkForAppUpdate();
      if (result === 'offline') {
        setUpdateStatusMsg(
          isEn
            ? 'You are currently offline. Please connect to the internet and try again.'
            : 'आप अभी ऑफ़लाइन हैं। कृपया इंटरनेट चालू करके पुनः प्रयास करें।'
        );
      } else if (result === 'updating') {
        setUpdateStatusMsg(
          isEn
            ? 'New update found! Refreshing app with the latest version...'
            : 'नया अपडेट मिल गया है! ऐप तुरंत ताज़ा होकर अपडेट हो रहा है...'
        );
      } else {
        setUpdateStatusMsg(
          isEn
            ? 'App checked & refreshed to the latest version ✓'
            : 'ऐप नवीनतम संस्करण पर अपडेट और ताज़ा हो रहा है ✓'
        );
      }
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleCopyPrivacyUrl = async () => {
    try {
      await navigator.clipboard.writeText(privacyUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      setCopiedUrl(false);
    }
  };

  const renderSupportContactBlock = () => (
    <div className="space-y-2.5 pt-1">
      <a
        href={`mailto:${SUPPORT_EMAIL}`}
        className="flex items-center gap-2.5 font-semibold hover:underline"
        style={{ color: 'var(--accent-soft-text)' }}
      >
        <Mail className="w-4 h-4 shrink-0" />
        <span>Email: {SUPPORT_EMAIL}</span>
      </a>
      <div className="flex flex-wrap items-center gap-4">
        <a
          href={`tel:+91${SUPPORT_PHONE}`}
          className="flex items-center gap-2 font-semibold hover:underline"
          style={{ color: 'var(--accent-soft-text)' }}
        >
          <Phone className="w-4 h-4 shrink-0" />
          <span>Phone: {SUPPORT_PHONE}</span>
        </a>
        <a
          href={`https://wa.me/91${SUPPORT_PHONE}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-[#25D366] hover:bg-[#1ebe5d]"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>WhatsApp: {SUPPORT_PHONE}</span>
        </a>
      </div>
    </div>
  );

  return (
    <div className="relative z-10 max-w-3xl mx-auto px-4 pt-4 pb-24 space-y-5">
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="w-11 h-11 rounded-full border flex items-center justify-center transition-transform active:scale-95 shrink-0"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
          aria-label={t.backLabel}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h2 className="text-xl font-bold font-serif flex items-center gap-2">
            {page === 'privacy' ? (
              <>
                <ShieldCheck className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                <span>{t.privacyPageTitle}</span>
              </>
            ) : (
              <>
                <Info className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                <span>{t.aboutPageTitle}</span>
              </>
            )}
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {t.legalSubtitle}
          </p>
        </div>
      </div>

      {page === 'privacy' ? (
        <article
          className="rounded-3xl border p-5 sm:p-6 space-y-5 text-sm leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
            color: 'var(--text-secondary)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <div>
              <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                शिव शक्ति जप (Shiv Shakti Jap)
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                अंतिम अद्यतन (Effective Date): 21 नवंबर 2026
              </p>
            </div>

            {privacyUrl && (
              <button
                type="button"
                onClick={handleCopyPrivacyUrl}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold min-h-[38px]"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--accent-soft-text)',
                }}
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? t.linkCopied : t.copyPrivacyLink}</span>
              </button>
            )}
          </div>

          <section className="space-y-1.5">
            <h4 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              1. परिचय एवं हमारी प्रतिबद्धता (Overview)
            </h4>
            <p>
              <strong>शिव शक्ति जप (Shiv Shakti Jap)</strong> आपकी निजता (Privacy) का पूर्ण सम्मान करता है। यह ऐप सभी भक्तों को बिना किसी ईमेल, पासवर्ड या व्यक्तिगत खाता पंजीकरण के सुरक्षित और शांतिपूर्ण डिजिटल मंत्र जाप का अनुभव देने के लिए बनाया गया है।
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              2. कौन-सा डेटा एकत्र होता है और कहाँ सुरक्षित रहता है? (Data Collection & Local Storage)
            </h4>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>केवल स्थानीय संग्रहण (On-Device Local Storage):</strong> आपका नाम, शहर, चुने हुए मंत्र, जाप संख्या, मालाएं, जाप इतिहास, रिमाइंडर और ऐप सेटिंग्स केवल आपके अपने फोन/ब्राउज़र के <code>localStorage</code> में सुरक्षित रहते हैं।
              </li>
              <li>
                <strong>कोई सर्वर संग्रहण नहीं (No External Server Collection):</strong> शिव शक्ति जप आपका कोई भी व्यक्तिगत डेटा (ईमेल, मोबाइल नंबर, पता, संपर्क सूची, फोटो या GPS लोकेशन) किसी बाहरी सर्वर पर नहीं भेजता, न ही किसी तीसरे पक्ष को बेचता या साझा करता है।
              </li>
            </ul>
          </section>

          <section className="space-y-1.5">
            <h4 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              3. माइक्रोफ़ोन व नोटिफिकेशन अनुमति (Microphone & Notification Permissions)
            </h4>
            <p>
              ऐप में दी गई वैकल्पिक <strong>&ldquo;माइक जाप (Voice Recognition)&rdquo;</strong> सुविधा केवल तभी माइक्रोफ़ोन का उपयोग करती है जब उपयोगकर्ता स्वयं माइक बटन चालू करे। आपकी आवाज़ कभी भी रिकॉर्ड, स्टोर या किसी सर्वर पर अपलोड नहीं की जाती। नोटिफिकेशन अनुमति का उपयोग केवल आपके द्वारा सेट किए गए दैनिक जाप रिमाइंडर के लिए किया जाता है।
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              4. ऑफ़लाइन कैशिंग व PWA (Offline Service Worker)
            </h4>
            <p>
              शिव शक्ति जप एक Progressive Web App (PWA) है जो आवश्यक इंटरफ़ेस फ़ाइलों, फ़ॉन्ट्स और माला के चित्रों को आपके डिवाइस में स्थानीय रूप से कैश करता है ताकि आप बिना इंटरनेट के भी निर्बाध मंत्र जाप कर सकें।
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              5. बच्चों की गोपनीयता (Children&apos;s Privacy — Families Policy)
            </h4>
            <p>
              शिव शक्ति जप सभी आयु वर्ग के उपयोगकर्ताओं के लिए पूर्णतः सुरक्षित और आध्यात्मिक सामग्री प्रदान करता है। हम जानबूझकर 13 वर्ष से कम आयु के बच्चों से कोई भी व्यक्तिगत पहचान योग्य जानकारी (PII) सर्वर पर एकत्र नहीं करते हैं।
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              6. उपयोगकर्ता अधिकार एवं डेटा हटाना (Data Deletion & User Control)
            </h4>
            <p>
              आपका सारा डेटा आपके ही डिवाइस में है, इसलिए आप जब चाहें इसे बदल सकते हैं या पूरी तरह मिटा सकते हैं। नीचे दिए बटन से आप एक क्लिक में अपना संपूर्ण स्थानीय डेटा मिटा सकते हैं:
            </p>
            <div className="pt-2">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold text-rose-600 border-rose-300 bg-rose-500/10 min-h-[42px]"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{t.deleteAllLocalDataBtn}</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllLocalData();
                      setConfirmClear(false);
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 min-h-[42px]"
                  >
                    {t.confirmDeleteAllDataBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold border min-h-[42px]"
                    style={{
                      backgroundColor: 'var(--bg-surface-soft)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {t.cancelLabel}
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="space-y-1.5 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <h4 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              7. संपर्क विवरण (Support & Contact)
            </h4>
            <p>इस गोपनीयता नीति से जुड़े किसी भी प्रश्न या सहायता हेतु हमसे संपर्क करें:</p>
            {renderSupportContactBlock()}
          </section>
        </article>
      ) : (
        <article
          className="rounded-3xl border p-5 sm:p-6 space-y-5 text-sm leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
            color: 'var(--text-secondary)',
          }}
        >
          <div className="flex items-center gap-4 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <img
              src="/pwa-192x192.png"
              alt="शिव शक्ति जप आइकन"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl border shadow-sm shrink-0"
              style={{ borderColor: 'var(--border-strong)' }}
            />
            <div>
              <h3 className="text-xl font-bold font-serif" style={{ color: 'var(--text-primary)' }}>
                शिव शक्ति जप (Shiv Shakti Jap)
              </h3>
              <p className="text-xs font-medium mt-0.5" style={{ color: 'var(--accent-soft-text)' }}>
                सभी भक्तों के लिए निःशुल्क डिजिटल मंत्र जाप व 108 मनका माला
              </p>
              <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                संस्करण {APP_VERSION} · Android PWA & ऑफ़लाइन साधना समर्थित
              </p>
            </div>
          </div>

          <section className="space-y-2">
            <h4 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              हमारा उद्देश्य (Our Mission)
            </h4>
            <p>
              <strong>शिव शक्ति जप (Shiv Shakti Jap)</strong> का निर्माण इस पावन उद्देश्य से किया गया है कि हर उम्र के भक्त—विशेषकर हमारे बड़े-बुजुर्ग—सरल, शुद्ध हिंदी में बिना किसी तकनीकी कठिनाई के अपनी नित्य मंत्र साधना कर सकें। चाहे आप घर पर हों, मंदिर में हों या यात्रा के दौरान, आपकी पवित्र माला सदैव आपके साथ उपलब्ध रहती है।
            </p>
          </section>

          <section className="space-y-2">
            <h4 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              प्रमुख विशेषताएँ (Key Highlights)
            </h4>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>तीन प्रामाणिक 108-मनका डिजिटल मालाएँ:</strong> रुद्राक्ष की माला, तुलसी की माला एवं मोती की माला — प्रत्येक 108 मनके पूर्ण होने पर मधुर मंदिर घंटी ध्वनि और कुल समय विवरण के साथ।
              </li>
              <li>
                <strong>मंत्र सुनें, स्वचालित व माइक जाप:</strong> शुद्ध हिंदी मंत्र उच्चारण सुनें, मनका छूकर तुरंत जाप करें या माइक से बोलकर साधना करें।
              </li>
              <li>
                <strong>9 प्रमुख मंत्र व कस्टम मंत्र सूची:</strong> ॐ नमः शिवाय, राधे राधे, राम-राम, हरे कृष्ण महामंत्र, गायत्री मंत्र आदि सहित अपने स्वयं के मंत्र जोड़ने की सुविधा।
              </li>
              <li>
                <strong>जाप रिमाइंडर, ऑफ़लाइन PWA एवं सुरक्षित डेटा:</strong> दैनिक जाप अलार्म, इंटरएक्टिव कैलेंडर और आपके डिवाइस में सुरक्षित जाप इतिहास।
              </li>
            </ul>
          </section>

          <section className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <h4 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              संपर्क एवं सहायता (Support & Contact)
            </h4>
            <p>किसी भी सुझाव, तकनीकी सहायता या आध्यात्मिक सहयोग के लिए हमसे सीधे संपर्क करें:</p>
            {renderSupportContactBlock()}
          </section>

          {/* Private Feedback Box — Goes Directly to Developer Email / WhatsApp, Never Public */}
          <section
            className="space-y-3 pt-4 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-base font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                  <Lock className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                  <span>{isEn ? 'Send Private Feedback' : 'गोपनीय सुझाव भेजें (Private Feedback)'}</span>
                </h4>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {isEn
                    ? 'Your feedback stays 100% private and is never shown publicly in the app. It goes directly to the developer.'
                    : 'आपका सुझाव पूरी तरह गोपनीय रहेगा और ऐप में किसी अन्य यूज़र को नहीं दिखेगा — यह सीधे डेवलपर तक पहुँचेगा।'}
                </p>
              </div>
            </div>

            <textarea
              rows={3}
              value={feedbackText}
              onChange={(e) => {
                setFeedbackText(e.target.value);
                if (feedbackNotice) setFeedbackNotice(null);
              }}
              placeholder={
                isEn
                  ? 'Write your private suggestion, new mantra request, or issue here...'
                  : 'अपना सुझाव, नया मंत्र या कोई भी समस्या यहाँ लिखें...'
              }
              className="w-full px-3.5 py-3 rounded-2xl border text-sm resize-none focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-surface-soft)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href={trimmedFeedback ? whatsappFeedbackHref : '#'}
                target={trimmedFeedback ? '_blank' : undefined}
                rel={trimmedFeedback ? 'noopener noreferrer' : undefined}
                onClick={(e) => handleFeedbackClick(e, 'whatsapp')}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl font-bold text-xs sm:text-sm text-white bg-[#25D366] hover:bg-[#1ebe5d] transition-transform active:scale-[0.98] min-h-[46px]"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{isEn ? 'Send Privately on WhatsApp' : 'WhatsApp पर गोपनीय भेजें'}</span>
              </a>

              <a
                href={trimmedFeedback ? mailtoFeedbackHref : '#'}
                onClick={(e) => handleFeedbackClick(e, 'email')}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl font-bold text-xs sm:text-sm text-white transition-transform active:scale-[0.98] min-h-[46px]"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>{isEn ? 'Send Privately via Email' : 'Email पर गोपनीय भेजें'}</span>
              </a>
            </div>

            {feedbackNotice && (
              <div
                className="px-3.5 py-2 rounded-xl text-xs font-medium border"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent-primary)',
                  color: 'var(--accent-soft-text)',
                }}
              >
                {feedbackNotice}
              </div>
            )}
          </section>

          {/* Play Store Bilingual Privacy Policy Summary & Button inside About Us */}
          <section
            className="space-y-3 pt-4 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <h4 className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <ShieldCheck className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              <span>गोपनीयता नीति (Privacy Policy)</span>
            </h4>

            <div
              className="rounded-2xl border p-3.5 sm:p-4 space-y-2.5 text-xs sm:text-sm leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-surface-soft)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <p>
                <strong style={{ color: 'var(--text-primary)' }}>हिंदी:</strong> शिव शक्ति जप (Shiv Shakti Jap) आपकी निजता का पूर्ण सम्मान करता है। यह ऐप यूज़र का कोई भी निजी डेटा किसी बाहरी सर्वर पर नहीं भेजती और न ही किसी को बेचती है। आपका नाम, शहर, चुने हुए मंत्र और संपूर्ण जाप रिकॉर्ड केवल आपके अपने डिवाइस (फोन/ब्राउज़र) में पूरी तरह सुरक्षित रहते हैं।
              </p>
              <p>
                <strong style={{ color: 'var(--text-primary)' }}>English:</strong> Shiv Shakti Jap fully respects your privacy. This app does not collect, upload, share, or sell any personal user data to external servers or third parties. Your name, city, custom mantras, and complete Jaap records remain stored strictly and safely on your own device.
              </p>
            </div>

            {onOpenPrivacy && (
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl border font-bold text-xs sm:text-sm transition-transform active:scale-[0.98] min-h-[46px]"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent-primary)',
                  color: 'var(--accent-soft-text)',
                }}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  {isEn
                    ? 'Read Complete Privacy Policy'
                    : 'पूरी गोपनीयता नीति पढ़ें (Open Full Privacy Policy)'}
                </span>
              </button>
            )}
          </section>

          {/* Check for App Update (PWA Auto-Update) — Bottom of About Us */}
          <section
            className="space-y-3 pt-4 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                  {isEn ? 'App Updates (PWA)' : 'ऐप अपडेट (ऑनलाइन नवीनतम संस्करण)'}
                </h4>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {updateAvailable
                    ? isEn
                      ? 'A new version is ready! Tap below to refresh immediately.'
                      : 'नया अपडेट तैयार है! तुरंत लागू करने के लिए नीचे बटन दबाएं।'
                    : isEn
                      ? `Installed version: v${APP_VERSION} · Your Jaap data stays safely preserved.`
                      : `वर्तमान संस्करण: v${APP_VERSION} · अपडेट के दौरान आपका सारा जाप डेटा सुरक्षित रहेगा।`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckForUpdate}
              disabled={checkingUpdate}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl font-bold text-sm border transition-transform active:scale-[0.98] min-h-[48px] disabled:opacity-60"
              style={
                updateAvailable
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      borderColor: 'var(--accent-primary)',
                      color: '#ffffff',
                    }
                  : {
                      backgroundColor: 'var(--bg-surface-soft)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }
              }
            >
              <RefreshCw className={`w-4 h-4 ${checkingUpdate ? 'animate-spin' : ''}`} />
              <span>
                {checkingUpdate
                  ? isEn
                    ? 'Checking for Update...'
                    : 'अपडेट चेक हो रहा है...'
                  : isEn
                    ? 'Check for App Update'
                    : 'ऐप अपडेट चेक करें (Check for App Update)'}
              </span>
            </button>

            {updateStatusMsg && (
              <div
                className="px-3.5 py-2.5 rounded-xl text-xs font-medium border"
                style={{
                  backgroundColor: 'var(--bg-surface-soft)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                {updateStatusMsg}
              </div>
            )}
          </section>
        </article>
      )}
    </div>
  );
};
