/* ======================= Cifrado que Apps Script no trae: curva P-256, HKDF y AES-GCM =======================
   Se usa para dos cosas: que el usuario y la clave de Tokko viajen cifrados desde la plataforma (solo este script los puede abrir)
   y para mandar los avisos a los celulares (Web Push exige cifrarlos y firmarlos así). */
var EC_ = { p: BigInt('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'), n: BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'), b: BigInt('0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b'), x: BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), y: BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5') };
var B0_ = BigInt(0), B1_ = BigInt(1), B2_ = BigInt(2), B3_ = BigInt(3), B8_ = BigInt(8);

/* bytes: acá siempre de 0 a 255; las funciones de Google los quieren de -128 a 127 */
function u8_(L) { return Array.prototype.map.call(L, function (x) { return x & 255; }); }
function s8_(L) { return Array.prototype.map.call(L, function (x) { x &= 255; return x > 127 ? x - 256 : x; }); }
function utf8_(t) { return u8_(Utilities.newBlob(String(t)).getBytes()); }
function deUtf8_(L) { return Utilities.newBlob(s8_(L)).getDataAsString('UTF-8'); }
function b64u_(L) { return Utilities.base64EncodeWebSafe(s8_(L)).replace(/=+$/, ''); }
function deB64u_(t) { t = String(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); while (t.length % 4) t += '='; return u8_(Utilities.base64DecodeWebSafe(t)); }
function sha_(L) { return u8_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s8_(L))); }
function hmac_(k, L) { return u8_(Utilities.computeHmacSha256Signature(s8_(L), s8_(k))); }
function azar_(n) { var L = []; while (L.length < n) L = L.concat(sha_(utf8_([Utilities.getUuid(), Utilities.getUuid(), Utilities.getUuid(), Date.now(), L.length].join('|')))); return L.slice(0, n); }
function aNum_(L) { return BigInt('0x' + (L.map(function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('') || '0')); }
function aBytes_(v, n) { var h = v.toString(16); while (h.length < n * 2) h = '0' + h; var L = []; for (var i = 0; i < h.length; i += 2) L.push(parseInt(h.substr(i, 2), 16)); return L; }

/* ----- curva ----- */
function mod_(a, m) { a %= m; return a < B0_ ? a + m : a; }
function inv_(a, m) { var r = mod_(a, m), s = m, x = B1_, y = B0_, q, t; while (r > B1_) { q = s / r; t = s % r; s = r; r = t; t = y - q * x; y = x; x = t; } return mod_(x, m); }
/* puntos [X, Y, Z]; Z en cero es el infinito */
function ecDoble_(P) {
  var p = EC_.p, X = P[0], Y = P[1], Z = P[2]; if (Z === B0_ || Y === B0_) return [B0_, B1_, B0_];
  var d = Z * Z % p, g = Y * Y % p, b = X * g % p, a = mod_(B3_ * (X - d) * (X + d), p), X3 = mod_(a * a - B8_ * b, p), Z3 = mod_((Y + Z) * (Y + Z) - g - d, p);
  return [X3, mod_(a * (BigInt(4) * b - X3) - B8_ * g * g, p), Z3];
}
function ecSuma_(P, Q) {
  var p = EC_.p; if (P[2] === B0_) return Q; if (Q[2] === B0_) return P;
  var z1 = P[2] * P[2] % p, z2 = Q[2] * Q[2] % p, u1 = P[0] * z2 % p, u2 = Q[0] * z1 % p, s1 = P[1] * Q[2] % p * z2 % p, s2 = Q[1] * P[2] % p * z1 % p, h = mod_(u2 - u1, p), r = mod_(s2 - s1, p);
  if (h === B0_) return r === B0_ ? ecDoble_(P) : [B0_, B1_, B0_];
  var hh = h * h % p, hc = hh * h % p, v = u1 * hh % p, X3 = mod_(r * r - hc - B2_ * v, p); return [X3, mod_(r * (v - X3) - s1 * hc, p), P[2] * Q[2] % p * h % p];
}
function ecPor_(k, P) {
  var T = [[B0_, B1_, B0_], P], i; for (i = 2; i < 16; i++) T.push(i % 2 ? ecSuma_(T[i - 1], P) : ecDoble_(T[i / 2]));
  var R = T[0], h = k.toString(16); for (i = 0; i < h.length; i++) { if (i) R = ecDoble_(ecDoble_(ecDoble_(ecDoble_(R)))); var d = parseInt(h.charAt(i), 16); if (d) R = ecSuma_(R, T[d]); } return R;
}
function ecPlano_(P) { var i = inv_(P[2], EC_.p), i2 = i * i % EC_.p; return [P[0] * i2 % EC_.p, P[1] * i2 % EC_.p * i % EC_.p]; }
function ecG_() { return [EC_.x, EC_.y, B1_]; }
function ecPub_(d) { var P = ecPlano_(ecPor_(aNum_(d), ecG_())); return [4].concat(aBytes_(P[0], 32), aBytes_(P[1], 32)); }
function ecClave_() { for (;;) { var d = azar_(32), v = aNum_(d); if (v > B0_ && v < EC_.n) return d; } }
/* secreto compartido entre una clave privada y una pública de 65 bytes */
function ecDh_(d, pub) {
  if (pub.length !== 65 || pub[0] !== 4) throw new Error('Clave pública rara'); var x = aNum_(pub.slice(1, 33)), y = aNum_(pub.slice(33)), p = EC_.p;
  if (x >= p || y >= p || mod_(y * y - (x * x % p * x - B3_ * x + EC_.b), p) !== B0_) throw new Error('Clave pública inválida'); return aBytes_(ecPlano_(ecPor_(aNum_(d), [x, y, B1_]))[0], 32);
}
/* firma ES256. El número de un solo uso sale del mensaje y de la clave (RFC 6979): nunca se repite */
function ecFirma_(d, msg) {
  var h = sha_(msg), n = EC_.n, z = aNum_(h), hz = aBytes_(z % n, 32), V = [], K = [], i; for (i = 0; i < 32; i++) { V.push(1); K.push(0); }
  K = hmac_(K, V.concat([0], d, hz)); V = hmac_(K, V); K = hmac_(K, V.concat([1], d, hz)); V = hmac_(K, V);
  for (;;) {
    V = hmac_(K, V); var k = aNum_(V);
    if (k > B0_ && k < n) { var r = ecPlano_(ecPor_(k, ecG_()))[0] % n, s = inv_(k, n) * mod_(z + r * aNum_(d), n) % n; if (r && s) return aBytes_(r, 32).concat(aBytes_(s, 32)); }
    K = hmac_(K, V.concat([0])); V = hmac_(K, V);
  }
}

/* ----- AES-128 en modo GCM ----- */
var SBOX_ = null;
function sbox_() { if (SBOX_) return SBOX_; var S = [], p = 1, q = 1; do { p = (p ^ (p << 1) ^ (p & 128 ? 0x11b : 0)) & 255; q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 128) q ^= 9; var x = q ^ (q << 1 | q >> 7) ^ (q << 2 | q >> 6) ^ (q << 3 | q >> 5) ^ (q << 4 | q >> 4); S[p] = (x ^ 99) & 255; } while (p !== 1); S[0] = 99; return (SBOX_ = S); }
function aesClave_(k) { var S = sbox_(), W = k.slice(), rc = 1; for (var i = 16; i < 176; i += 4) { var t = W.slice(i - 4, i); if (i % 16 === 0) { t = [S[t[1]] ^ rc, S[t[2]], S[t[3]], S[t[0]]]; rc = (rc << 1 ^ (rc & 128 ? 0x11b : 0)) & 255; } for (var j = 0; j < 4; j++) W.push(W[i - 16 + j] ^ t[j]); } return W; }
function aesBloque_(W, b) {
  var S = sbox_(), s = b.map(function (x, i) { return x ^ W[i]; }), r, i, c;
  for (r = 1; r <= 10; r++) {
    var t = []; for (i = 0; i < 16; i++) t.push(S[s[(i + (i % 4) * 4) % 16]]);
    if (r < 10) for (c = 0; c < 16; c += 4) { var a = t.slice(c, c + 4), e = a[0] ^ a[1] ^ a[2] ^ a[3]; for (i = 0; i < 4; i++) { var y = a[i] ^ a[(i + 1) % 4]; t[c + i] = a[i] ^ e ^ ((y << 1 ^ (y & 128 ? 0x11b : 0)) & 255); } }
    for (i = 0; i < 16; i++) s[i] = t[i] ^ W[r * 16 + i];
  } return s;
}
function ghash_(H, L) {
  function p32(b, i) { return (b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]) >>> 0; } var h = [p32(H, 0), p32(H, 4), p32(H, 8), p32(H, 12)], y = [0, 0, 0, 0];
  for (var o = 0; o < L.length; o += 16) {
    y = [y[0] ^ p32(L, o), y[1] ^ p32(L, o + 4), y[2] ^ p32(L, o + 8), y[3] ^ p32(L, o + 12)]; var z0 = 0, z1 = 0, z2 = 0, z3 = 0, v0 = h[0], v1 = h[1], v2 = h[2], v3 = h[3];
    for (var i = 0; i < 128; i++) { if (y[i >> 5] >>> (31 - (i & 31)) & 1) { z0 ^= v0; z1 ^= v1; z2 ^= v2; z3 ^= v3; } var c = v3 & 1; v3 = (v3 >>> 1 | v2 << 31) >>> 0; v2 = (v2 >>> 1 | v1 << 31) >>> 0; v1 = (v1 >>> 1 | v0 << 31) >>> 0; v0 = v0 >>> 1; if (c) v0 = (v0 ^ 0xe1000000) >>> 0; }
    y = [z0, z1, z2, z3];
  }
  return [].concat.apply([], y.map(function (x) { x >>>= 0; return [x >>> 24, x >>> 16 & 255, x >>> 8 & 255, x & 255]; }));
}
function gcm_(k, iv, dat, abre) {
  var W = aesClave_(k), H = aesBloque_(W, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), J = iv.concat([0, 0, 0, 1]), sello = abre ? dat.slice(-16) : null, D = abre ? dat.slice(0, -16) : dat, out = [], i, n, K;
  for (i = 0, n = 2; i < D.length; i += 16, n++) { K = aesBloque_(W, iv.concat([n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255])); for (var j = 0; j < 16 && i + j < D.length; j++) out.push(D[i + j] ^ K[j]); }
  var C = abre ? D : out, G = C.slice(); while (G.length % 16) G.push(0); var bl = C.length * 8; G = G.concat([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [bl >>> 24, bl >>> 16 & 255, bl >>> 8 & 255, bl & 255]);
  var E = aesBloque_(W, J), T = ghash_(H, G).map(function (x, q) { return x ^ E[q]; });
  if (!abre) return out.concat(T); var mal = 0; T.forEach(function (x, q) { mal |= x ^ sello[q]; }); if (mal || sello.length !== 16) throw new Error('No se pudo descifrar'); return out;
}

/* ----- sobre cerrado: lo cierra la plataforma con la clave pública de este script y solo este script lo abre ----- */
function sobreClave_() { var pr = PropertiesService.getScriptProperties(), d = pr.getProperty('rbPriv'); if (!d) { d = b64u_(ecClave_()); pr.setProperty('rbPriv', d); } return deB64u_(d); }
function sobreAbre_(o) { var x = ecDh_(sobreClave_(), deB64u_(o.e)), M = hmac_(hmac_(deB64u_(o.s), x), utf8_('juntos-tokko').concat([1])); return deUtf8_(gcm_(M.slice(0, 16), M.slice(16, 28), deB64u_(o.d), true)); }

/* ----- avisos al celular (Web Push) ----- */
function vapid_() {
  var pr = PropertiesService.getScriptProperties(), d = pr.getProperty('vapid'), p = pr.getProperty('vapidPub');
  if (!d || !p) { d = ecClave_(); p = b64u_(ecPub_(d)); d = b64u_(d); pr.setProperties({ vapid: d, vapidPub: p }); } return { d: deB64u_(d), p: p };
}
var _jwt = {};
function vapidJwt_(origen) {
  if (_jwt[origen]) return _jwt[origen]; var c = CacheService.getScriptCache(), k = 'jwt' + origen, j = c.get(k); if (j) return (_jwt[origen] = j);
  var v = vapid_(), t = b64u_(utf8_(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))) + '.' + b64u_(utf8_(JSON.stringify({ aud: origen, exp: Math.floor(Date.now() / 1000) + 43200, sub: LINK_PLATAFORMA })));
  j = t + '.' + b64u_(ecFirma_(v.d, utf8_(t))); try { c.put(k, j, 21600); } catch (e) {} return (_jwt[origen] = j);
}
/* arma el pedido cifrado para un teléfono; efi y sal solo se pasan en las pruebas */
function pushPedido_(sub, texto, op, efi, sal) {
  var ua = deB64u_(sub.keys.p256dh), au = deB64u_(sub.keys.auth), d = efi || ecClave_(), pub = ecPub_(d), s = sal || azar_(16);
  var ikm = hmac_(hmac_(au, ecDh_(d, ua)), utf8_('WebPush: info').concat([0], ua, pub, [1])), prk = hmac_(s, ikm);
  var k = hmac_(prk, utf8_('Content-Encoding: aes128gcm').concat([0, 1])).slice(0, 16), iv = hmac_(prk, utf8_('Content-Encoding: nonce').concat([0, 1])).slice(0, 12);
  var cuerpo = s.concat([0, 0, 16, 0, 65], pub, gcm_(k, iv, utf8_(texto).concat([2]))); op = op || {};
  var h = { 'Content-Encoding': 'aes128gcm', TTL: String(op.ttl || 86400), Urgency: op.urg || 'high', Authorization: 'vapid t=' + vapidJwt_((/^https:\/\/[^\/]+/.exec(sub.endpoint) || [''])[0]) + ', k=' + vapid_().p }; if (op.tema) h.Topic = String(op.tema).replace(/[^\w-]/g, '').slice(0, 32);
  return { url: sub.endpoint, method: 'post', contentType: 'application/octet-stream', payload: s8_(cuerpo), headers: h, muteHttpExceptions: true };
}
