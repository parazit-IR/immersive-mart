"use strict";

const dns = require("node:dns");

dns.setServers(["1.1.1.1", "8.8.8.8"]);

const origLookup = dns.lookup.bind(dns);

dns.lookup = function lookupWithCaresFallback(hostname, options, callback) {
  if (typeof options === "function") {
    callback = options;
    options = {};
  } else if (typeof options === "number") {
    options = { family: options };
  } else {
    options = options || {};
  }

  if (
    !hostname ||
    hostname === "localhost" ||
    /^[0-9.]+$/.test(hostname) ||
    hostname.includes(":")
  ) {
    return origLookup(hostname, options, callback);
  }

  dns.resolve4(hostname, (err, addresses) => {
    if (err || !addresses || addresses.length === 0) {
      return origLookup(hostname, options, callback);
    }
    if (options.all) {
      return callback(
        null,
        addresses.map((address) => ({ address, family: 4 }))
      );
    }
    return callback(null, addresses[0], 4);
  });
};

dns.promises.lookup = function promisesLookupWithCaresFallback(hostname, options) {
  return new Promise((resolve, reject) => {
    dns.lookup(hostname, options || {}, (err, address, family) => {
      if (err) {
        return reject(err);
      }
      if (options && options.all) {
        return resolve(address);
      }
      return resolve({ address, family });
    });
  });
};
