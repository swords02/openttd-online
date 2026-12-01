// These events measure link activations, not completed transfers or installs.
// Let the browser handle navigation and downloads even if Analytics is blocked.
(function () {
  'use strict';
  var ipa = document.getElementById('ipa-download');
  if (ipa && ipa.tagName === 'A' && ipa.hasAttribute('download')) {
    ipa.addEventListener('click', function () {
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'ipa_download', {
          send_to: 'G-31GTGZ1Y7T',
          file_name: ipa.getAttribute('download'),
          file_extension: 'ipa',
          link_url: ipa.href,
          link_text: ipa.textContent.trim(),
          transport_type: 'beacon'
        });
      }
    });
  }
  var beta = document.getElementById('testflight-link');
  if (beta) {
    beta.addEventListener('click', function () {
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'ios_testflight_click', {
          send_to: 'G-31GTGZ1Y7T',
          link_url: beta.href,
          transport_type: 'beacon'
        });
      }
    });
  }
}());
