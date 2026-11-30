import type { Language } from './types';

export interface TranslationContent {
  nav: {
    howItWorks: string;
    supported: string;
    history: string;
    faq: string;
    pasteAction: string;
  };
  hero: {
    title: string;
    subtitle: string;
    inputLabel: string;
    placeholder: string;
    pasteButton: string;
    clearButton: string;
    fetchButton: string;
    fetchingButton: string;
    supportedInlineLabel: string;
    clipboardDenied: string;
  };
  result: {
    previewVideo: string;
    closePreview: string;
    qualityHeader: string;
    formatHeader: string;
    sizeHeader: string;
    actionHeader: string;
    downloadHd: string;
    downloadSd: string;
    downloading: string;
    copyLink: string;
    copied: string;
    downloadThumb: string;
    sizeUnknown: string;
    hdDescription: string;
    sdDescription: string;
    durationLabel: string;
  };
  errors: {
    emptyUrl: string;
    invalidUrl: string;
    notFacebook: string;
    privateOrMissing: string;
    generic: string;
    retry: string;
  };
  history: {
    heading: string;
    subheading: string;
    clearAll: string;
    reload: string;
    remove: string;
    emptyTitle: string;
    emptyBody: string;
  };
  steps: {
    heading: string;
    subheading: string;
    items: Array<{ num: string; title: string; body: string }>;
  };
  supported: {
    heading: string;
    subheading: string;
    items: Array<{ title: string; example: string; note: string }>;
  };
  faq: {
    heading: string;
    items: Array<{ q: string; a: string }>;
  };
  footer: {
    disclaimer: string;
    copyright: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationContent> = {
  bn: {
    nav: {
      howItWorks: 'কিভাবে কাজ করে',
      supported: 'সাপোর্টেড লিংক',
      history: 'সাম্প্রতিক',
      faq: 'জিজ্ঞাসা',
      pasteAction: 'লিংক পেস্ট করুন',
    },
    hero: {
      title: 'ফেসবুক ভিডিও ডাউনলোড করুন মুহূর্তেই',
      subtitle:
        'যেকোনো পাবলিক ফেসবুক ভিডিও, রিলস বা ওয়াচ লিংক পেস্ট করে সরাসরি HD এবং SD কোয়ালিটিতে MP4 ফাইল সেভ করুন।',
      inputLabel: 'ফেসবুক ভিডিওর লিংক',
      placeholder: 'এখানে ফেসবুক ভিডিওর লিংক পেস্ট করুন (যেমন: https://www.facebook.com/watch?v=...)',
      pasteButton: 'পেস্ট',
      clearButton: 'মুছুন',
      fetchButton: 'ভিডিও খুঁজুন',
      fetchingButton: 'খোঁজা হচ্ছে...',
      supportedInlineLabel: 'সাপোর্টেড:',
      clipboardDenied: 'ক্লিপবোর্ড অ্যাক্সেস মেলেনি — ইনপুট বক্সে Ctrl+V বা লং-প্রেস করে পেস্ট করুন।',
    },
    result: {
      previewVideo: 'প্লে করে দেখুন',
      closePreview: 'প্রিভিউ বন্ধ করুন',
      qualityHeader: 'কোয়ালিটি',
      formatHeader: 'ফরম্যাট',
      sizeHeader: 'সাইজ',
      actionHeader: 'অ্যাকশন',
      downloadHd: 'HD ডাউনলোড',
      downloadSd: 'SD ডাউনলোড',
      downloading: 'শুরু হচ্ছে...',
      copyLink: 'লিংক কপি',
      copied: 'কপি হয়েছে',
      downloadThumb: 'থাম্বনেইল JPG সেভ করুন',
      sizeUnknown: 'অজানা',
      hdDescription: 'উচ্চ রেজোলিউশন',
      sdDescription: 'সাধারণ রেজোলিউশন',
      durationLabel: 'দৈর্ঘ্য',
    },
    errors: {
      emptyUrl: 'অনুগ্রহ করে প্রথমে একটি ফেসবুক ভিডিওর লিংক লিখুন বা পেস্ট করুন।',
      invalidUrl: 'লিংকের ফরম্যাট সঠিক নয়। https:// দিয়ে শুরু হওয়া সম্পূর্ণ লিংক দিন।',
      notFacebook: 'শুধুমাত্র facebook.com অথবা fb.watch লিংক এখানে কাজ করবে।',
      privateOrMissing:
        'এই লিংক থেকে পাবলিক ভিডিও পাওয়া যায়নি। ভিডিওটি Private বা Friends-only হলে ডাউনলোড করা যায় না — পোস্টটি Public আছে কিনা যাচাই করুন।',
      generic: 'ভিডিওটি আনতে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
      retry: 'আবার চেষ্টা করুন',
    },
    history: {
      heading: 'সাম্প্রতিক ডাউনলোড',
      subheading: 'আপনার ব্রাউজারে সংরক্ষিত সাম্প্রতিক লিংকগুলো এখান থেকে দ্রুত রিলোড করতে পারবেন।',
      clearAll: 'সব মুছুন',
      reload: 'আবার লোড করুন',
      remove: 'সরান',
      emptyTitle: 'এখনো কোনো ভিডিও খোঁজা হয়নি',
      emptyBody: 'উপরের বক্সে একটি ফেসবুক ভিডিও লিংক পেস্ট করলে আপনার সাম্প্রতিক তালিকা এখানে দেখা যাবে।',
    },
    steps: {
      heading: 'মাত্র তিন ধাপে ভিডিও ডাউনলোড',
      subheading: 'কোনো সফটওয়্যার বা অ্যাকাউন্ট লগইন ছাড়াই সরাসরি ব্রাউজার থেকে সেভ করুন।',
      items: [
        {
          num: '01.',
          title: 'ভিডিও লিংক কপি করুন',
          body: 'ফেসবুক অ্যাপ বা ব্রাউজারে ভিডিওর Share বাটনে ট্যাপ করে Copy Link নির্বাচন করুন।',
        },
        {
          num: '02.',
          title: 'উপরের বক্সে পেস্ট করুন',
          body: 'পেস্ট বাটনে ক্লিক করে লিংক বসান এবং ভিডিও খুঁজুন চাপুন।',
        },
        {
          num: '03.',
          title: 'কোয়ালিটি বেছে সেভ করুন',
          body: 'প্রিভিউ দেখে HD বা SD MP4 ডাউনলোড বাটনে ক্লিক করলেই ফাইল সেভ হয়ে যাবে।',
        },
      ],
    },
    supported: {
      heading: 'যেসব ফেসবুক লিংক সাপোর্ট করে',
      subheading: 'ডেস্কটপ, মোবাইল ব্রাউজার এবং ফেসবুক অ্যাপ থেকে কপি করা সব স্ট্যান্ডার্ড পাবলিক লিংক কাজ করে।',
      items: [
        {
          title: 'Facebook Watch ও পেজ ভিডিও',
          example: 'https://www.facebook.com/watch/?v=1234567890',
          note: 'পাবলিক পেজ ও ক্রিয়েটর ভিডিও সরাসরি HD/SD-তে আসে।',
        },
        {
          title: 'Facebook Reels',
          example: 'https://www.facebook.com/reel/1234567890',
          note: 'শর্ট ভার্টিকাল রিলস ওয়াটারমার্ক ছাড়াই মূল MP4 হিসেবে সেভ হয়।',
        },
        {
          title: 'fb.watch শর্ট লিংক',
          example: 'https://fb.watch/abc123XYZ/',
          note: 'ফেসবুকের সংক্ষিপ্ত শেয়ার লিংক স্বয়ংক্রিয়ভাবে রিজলভ হয়।',
        },
        {
          title: 'Share ও মোবাইল লিংক',
          example: 'https://www.facebook.com/share/v/abc123/',
          note: 'নতুন /share/v/ বা /share/r/ ও m.facebook.com লিংক সাপোর্টেড।',
        },
      ],
    },
    faq: {
      heading: 'সাধারণ জিজ্ঞাসা',
      items: [
        {
          q: 'ডাউনলোড করা ভিডিও ফোনের বা কম্পিউটারের কোথায় সেভ হয়?',
          a: 'আপনার ব্রাউজারের নির্ধারিত Downloads ফোল্ডারে সরাসরি MP4 ফাইল হিসেবে সেভ হবে।',
        },
        {
          q: 'প্রাইভেট গ্রুপ বা ফ্রেন্ডস-অনলি ভিডিও কি ডাউনলোড করা যাবে?',
          a: 'না। প্রাইভেসি ও নিরাপত্তা নীতির কারণে শুধুমাত্র Public সেটিংসে থাকা ভিডিওগুলোই এখান থেকে ডাউনলোড করা যায়।',
        },
        {
          q: 'অনেক সময় শুধু SD পাওয়া যায়, HD দেখা যায় না কেন?',
          a: 'ভিডিও আপলোডকারী যদি লো-রেজোলিউশনে আপলোড করেন অথবা ফেসবুক ওই ভিডিওর জন্য শুধুমাত্র SD স্ট্রিম উন্মুক্ত রাখে, তবেই শুধু SD অপশন দেখায়।',
        },
        {
          q: 'এটি ব্যবহার করতে কি ফেসবুক অ্যাকাউন্ট লগইন করতে হবে?',
          a: 'না, কোনো লগইন বা পাসওয়ার্ডের প্রয়োজন নেই। আপনি যেসব লিংক খুঁজবেন তা কেবল আপনার নিজস্ব ব্রাউজারেই সাময়িকভাবে থাকে।',
        },
      ],
    },
    footer: {
      disclaimer:
        'দায়িত্বশীল ব্যবহার: শুধুমাত্র পাবলিক ফেসবুক ভিডিও ডাউনলোডের জন্য। কনটেন্ট নির্মাতাদের কপিরাইট ও মেধাস্বত্বের প্রতি সম্মান রাখুন।',
      copyright: 'FBVault · পাবলিক ফেসবুক ভিডিও ডাউনলোড ইউটিলিটি',
    },
  },
  en: {
    nav: {
      howItWorks: 'How it works',
      supported: 'Supported links',
      history: 'Recent',
      faq: 'FAQ',
      pasteAction: 'Paste Link',
    },
    hero: {
      title: 'Download Facebook Videos in Seconds',
      subtitle:
        'Paste any public Facebook video, Reel, or Watch link to preview and save directly as an HD or SD MP4 file.',
      inputLabel: 'Facebook video link',
      placeholder: 'Paste Facebook video URL here (e.g., https://www.facebook.com/watch?v=...)',
      pasteButton: 'Paste',
      clearButton: 'Clear',
      fetchButton: 'Fetch Video',
      fetchingButton: 'Fetching...',
      supportedInlineLabel: 'Supports:',
      clipboardDenied: 'Clipboard permission denied — press Ctrl+V or long-press inside the box to paste.',
    },
    result: {
      previewVideo: 'Play Preview',
      closePreview: 'Close Preview',
      qualityHeader: 'Quality',
      formatHeader: 'Format',
      sizeHeader: 'File Size',
      actionHeader: 'Action',
      downloadHd: 'Download HD',
      downloadSd: 'Download SD',
      downloading: 'Starting...',
      copyLink: 'Copy link',
      copied: 'Copied',
      downloadThumb: 'Save Thumbnail JPG',
      sizeUnknown: 'Unknown',
      hdDescription: 'High definition stream',
      sdDescription: 'Standard definition stream',
      durationLabel: 'Duration',
    },
    errors: {
      emptyUrl: 'Please enter or paste a Facebook video link first.',
      invalidUrl: 'Invalid link format. Paste a complete URL starting with https://.',
      notFacebook: 'Only Facebook links (facebook.com, fb.watch, m.facebook.com) are supported.',
      privateOrMissing:
        'No downloadable public video was found at this URL. Private or Friends-only videos cannot be accessed — check that the post is Public.',
      generic: 'Could not retrieve the video right now. Please try again in a moment.',
      retry: 'Try again',
    },
    history: {
      heading: 'Recent Fetches',
      subheading: 'Links you recently checked are stored locally in your browser for quick reloading.',
      clearAll: 'Clear all',
      reload: 'Reload',
      remove: 'Remove',
      emptyTitle: 'No recent videos yet',
      emptyBody: 'Paste a Facebook video link above and your recent lookups will appear here.',
    },
    steps: {
      heading: 'Three Simple Steps to Save',
      subheading: 'No desktop software or Facebook login required — downloads stream directly to your browser.',
      items: [
        {
          num: '01.',
          title: 'Copy the video link',
          body: 'Open the video in Facebook, tap Share, and select Copy Link.',
        },
        {
          num: '02.',
          title: 'Paste in the box above',
          body: 'Click Paste to insert your link and press Fetch Video.',
        },
        {
          num: '03.',
          title: 'Pick quality & download',
          body: 'Preview the video and click Download HD or SD to save the MP4 file.',
        },
      ],
    },
    supported: {
      heading: 'Supported Facebook URL Formats',
      subheading: 'Works with standard public URLs copied from mobile apps, mobile web, and desktop browsers.',
      items: [
        {
          title: 'Facebook Watch & Page Videos',
          example: 'https://www.facebook.com/watch/?v=1234567890',
          note: 'Public page posts and Watch feeds extract in HD and SD when available.',
        },
        {
          title: 'Facebook Reels',
          example: 'https://www.facebook.com/reel/1234567890',
          note: 'Saves vertical short-form Reels cleanly as native MP4.',
        },
        {
          title: 'fb.watch Short Links',
          example: 'https://fb.watch/abc123XYZ/',
          note: 'Automatically resolves shortened Facebook share links.',
        },
        {
          title: 'Share & Mobile URLs',
          example: 'https://www.facebook.com/share/v/abc123/',
          note: 'Supports /share/v/, /share/r/, and m.facebook.com links.',
        },
      ],
    },
    faq: {
      heading: 'Frequently Asked Questions',
      items: [
        {
          q: 'Where are downloaded videos saved?',
          a: 'Files save directly into your browser’s default Downloads folder as standard .mp4 video files.',
        },
        {
          q: 'Can I download private group or friends-only videos?',
          a: 'No. Only publicly accessible Facebook posts can be fetched and downloaded.',
        },
        {
          q: 'Why does only SD appear on some videos?',
          a: 'Available resolutions depend on what the uploader uploaded and what Facebook exposes publicly for that video.',
        },
        {
          q: 'Do I need to sign in with my Facebook account?',
          a: 'No login is required. Your lookup history stays strictly in your own browser storage.',
        },
      ],
    },
    footer: {
      disclaimer:
        'Use responsibly: designed for public Facebook videos only. Respect original creators’ copyright and intellectual property.',
      copyright: 'FBVault · Public Facebook Video Download Utility',
    },
  },
};
