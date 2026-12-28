#pragma once
#include <WiFi.h>
#include <ArduinoJson.h>
#include <vector>

#include "mbedtls/sha1.h"
#include "mbedtls/sha256.h"
#include "mbedtls/aes.h"
#include "esp_system.h"


// ============================================================
// Utility functions
// ============================================================

static void sha1(const uint8_t *data, size_t len, uint8_t out[20])
{
    mbedtls_sha1_context ctx;

    mbedtls_sha1_init(&ctx);
    mbedtls_sha1_starts(&ctx);
    mbedtls_sha1_update(&ctx, data, len);
    mbedtls_sha1_finish(&ctx, out);
    mbedtls_sha1_free(&ctx);
}


static void sha256(const uint8_t *data, size_t len, uint8_t out[32])
{
    mbedtls_sha256_context ctx;

    mbedtls_sha256_init(&ctx);
    mbedtls_sha256_starts(&ctx, 0);
    mbedtls_sha256_update(&ctx, data, len);
    mbedtls_sha256_finish(&ctx, out);
    mbedtls_sha256_free(&ctx);
}


static void printHex(const uint8_t *data, size_t len)
{
    for (size_t i = 0; i < len; i++) {
        if (data[i] < 16) Serial.print('0');
        Serial.print(data[i], HEX);
    }
    Serial.println();
}


// SHA256(A || B)
static void sha256Concat(
    const uint8_t *a, size_t aLen,
    const uint8_t *b, size_t bLen,
    uint8_t out[32])
{
    uint8_t *tmp = (uint8_t *)malloc(aLen + bLen);

    if (!tmp) {
        Serial.println("sha256Concat: malloc failed");
        return;
    }

    memcpy(tmp, a, aLen);
    memcpy(tmp + aLen, b, bLen);

    sha256(tmp, aLen + bLen, out);

    free(tmp);
}


// ============================================================
// Persistent HTTP session
// ============================================================

class PersistentSession
{
private:
    String address;
    WiFiClient client;

    String cookie;

    uint32_t timeoutMs;

    // ปลั๊ก Tapo ปิด keep-alive connection ที่ว่างเกินไม่กี่วินาทีเอง แต่ฝั่ง ESP32 ยังเห็นว่า
    // connected อยู่ — ส่ง request บน socket ที่ตายแล้วจะรอจน timeout (~5 วิ) แล้วต้อง login ใหม่
    // จึงเปิด TCP ใหม่ถ้าว่างเกินค่านี้ (session cookie ยังใช้ต่อได้ ไม่ต้อง handshake ใหม่)
    static const uint32_t IDLE_RECONNECT_MS = 2000;
    unsigned long lastActivityMs = 0;

    // Buffer used for HTTP body/header parsing.
    uint8_t buffer[1024];
    size_t bufferStart = 0;
    size_t bufferEnd = 0;

    bool fillBuffer()
    {
        if (!client.connected()) {
            return false;
        }

        if (bufferEnd >= sizeof(buffer)) {
            return false;
        }

        int n = client.read(
            buffer + bufferEnd,
            sizeof(buffer) - bufferEnd
        );

        if (n <= 0) {
            return false;
        }

        bufferEnd += n;
        return true;
    }

    int readByte()
    {
        unsigned long start = millis();

        while (true) {
            if (bufferStart < bufferEnd) {
                return buffer[bufferStart++];
            }

            if (millis() - start > timeoutMs) {
                return -1;
            }

            if (!fillBuffer()) {
                delay(1);
            }
        }
    }

    String readLine()
    {
        String line;

        while (true) {
            int c = readByte();

            if (c < 0) {
                return "";
            }

            line += (char)c;

            if (line.length() >= 2 &&
                line[line.length() - 2] == '\r' &&
                line[line.length() - 1] == '\n') {

                return line;
            }

            // Protect against malformed giant headers.
            if (line.length() > 2048) {
                return "";
            }
        }
    }

    size_t readBytesExact(uint8_t *dst, size_t length)
    {
        size_t total = 0;

        while (total < length) {

            // First consume anything already buffered.
            if (bufferStart < bufferEnd) {
                size_t available = bufferEnd - bufferStart;
                size_t wanted = length - total;
                size_t n = min(available, wanted);

                memcpy(dst + total,
                       buffer + bufferStart,
                       n);

                bufferStart += n;
                total += n;
                continue;
            }

            unsigned long start = millis();

            while (client.available() == 0) {
                if (!client.connected()) {
                    return total;
                }

                if (millis() - start > timeoutMs) {
                    return total;
                }

                delay(1);
            }

            int n = client.read(dst + total, length - total);

            if (n <= 0) {
                return total;
            }

            total += n;
        }

        return total;
    }

    void parseSetCookie(const String &value)
    {
        int semicolon = value.indexOf(';');

        String firstPart;

        if (semicolon >= 0) {
            firstPart = value.substring(0, semicolon);
        } else {
            firstPart = value;
        }

        firstPart.trim();

        // Original Python implementation stores one cookie.
        if (firstPart.length() > 0) {
            cookie = firstPart;
        }
    }

public:

    PersistentSession(
        const String &addr,
        uint32_t timeout = 5000
    )
        : address(addr),
          timeoutMs(timeout)
    {
    }

    bool connect()
    {
        if (client.connected()) {
            return true;
        }

        bufferStart = 0;
        bufferEnd = 0;

        Serial.printf(
            "Connecting to %s:80\n",
            address.c_str()
        );

        if (!client.connect(address.c_str(), 80)) {
            Serial.println("TCP connection failed");
            return false;
        }

        client.setTimeout(timeoutMs);

        return true;
    }

    void close()
    {
        client.stop();

        bufferStart = 0;
        bufferEnd = 0;
    }

    bool connected()
    {
        return client.connected();
    }

    bool post(
        const String &path,
        const uint8_t *data,
        size_t dataLength,
        std::vector<uint8_t> &response
    )
    {
        if (client.connected() && millis() - lastActivityMs > IDLE_RECONNECT_MS) {
            close();
        }

        if (!connect()) {
            return false;
        }

        String request;

        request += "POST /app/";
        request += path;
        request += " HTTP/1.1\r\n";

        request += "Host: ";
        request += address;
        request += "\r\n";

        request += "Content-Length: ";
        request += String(dataLength);
        request += "\r\n";

        request += "Connection: keep-alive\r\n";

        if (cookie.length() > 0) {
            request += "Cookie: ";
            request += cookie;
            request += "\r\n";
        }

        request += "\r\n";

        bool sent = true;

        if (client.write(
                (const uint8_t *)request.c_str(),
                request.length()) != request.length()) {
            sent = false;
        }

        if (sent && dataLength > 0) {
            if (client.write(data, dataLength) != dataLength) {
                sent = false;
            }
        }

        // Same basic recovery behavior as the Python version.
        if (!sent) {

            Serial.println(
                "Send failed; reconnecting..."
            );

            close();

            if (!connect()) {
                return false;
            }

            if (client.write(
                    (const uint8_t *)request.c_str(),
                    request.length()) != request.length()) {
                return false;
            }

            if (dataLength > 0) {
                if (client.write(data, dataLength) != dataLength) {
                    return false;
                }
            }
        }

        // ----------------------------------------------------
        // HTTP status line
        // ----------------------------------------------------

        String statusLine = readLine();

        if (statusLine.length() == 0) {
            Serial.println("No HTTP response");
            return false;
        }

        Serial.print("HTTP: ");
        Serial.print(statusLine);

        int firstSpace = statusLine.indexOf(' ');

        if (firstSpace < 0) {
            return false;
        }

        int secondSpace = statusLine.indexOf(
            ' ',
            firstSpace + 1
        );

        if (secondSpace < 0) {
            return false;
        }

        int statusCode = statusLine.substring(
            firstSpace + 1,
            secondSpace
        ).toInt();

        // ----------------------------------------------------
        // Headers
        // ----------------------------------------------------

        size_t contentLength = 0;

        while (true) {

            String line = readLine();

            if (line.length() == 0) {
                return false;
            }

            if (line == "\r\n") {
                break;
            }

            // Remove CR/LF.
            line.trim();

            int colon = line.indexOf(':');

            if (colon < 0) {
                continue;
            }

            String key = line.substring(0, colon);
            String value = line.substring(colon + 1);

            key.trim();
            value.trim();

            String lowerKey = key;
            lowerKey.toLowerCase();

            if (lowerKey == "content-length") {
                contentLength = value.toInt();
            }
            else if (lowerKey == "set-cookie") {
                parseSetCookie(value);
            }
        }

        if (statusCode != 200) {
            Serial.printf(
                "HTTP error: %d\n",
                statusCode
            );
            return false;
        }

        // ----------------------------------------------------
        // Body
        // ----------------------------------------------------

        response.resize(contentLength);

        if (contentLength > 0) {

            size_t received = readBytesExact(
                response.data(),
                contentLength
            );

            if (received != contentLength) {
                Serial.printf(
                    "Body incomplete: %u/%u\n",
                    (unsigned)received,
                    (unsigned)contentLength
                );

                return false;
            }
        }

        lastActivityMs = millis();

        return true;
    }
};


// ============================================================
// TP-Link authentication protocol
// ============================================================

class AuthProtocol
{
private:

    String address;
    String username;
    String password;

    PersistentSession session;

    uint8_t key[16];
    uint8_t iv[12];
    uint32_t seq;
    uint8_t sig[28];

    bool initialized = false;

    // --------------------------------------------------------
    // auth_hash =
    //
    // SHA256(
    //     SHA1(username) ||
    //     SHA1(password)
    // )
    // --------------------------------------------------------

    void calcAuthHash(
        const String &user,
        const String &pass,
        uint8_t output[32])
    {
        uint8_t userSha[20];
        uint8_t passSha[20];

        sha1(
            (const uint8_t *)user.c_str(),
            user.length(),
            userSha
        );

        sha1(
            (const uint8_t *)pass.c_str(),
            pass.length(),
            passSha
        );

        uint8_t combined[40];

        memcpy(combined, userSha, 20);
        memcpy(combined + 20, passSha, 20);

        sha256(combined, 40, output);
    }


    // --------------------------------------------------------
    // AES-128-CBC
    // --------------------------------------------------------

    bool aesEncrypt(
        const uint8_t *input,
        size_t length,
        const uint8_t aesKey[16],
        const uint8_t aesIv[16],
        std::vector<uint8_t> &output
    )
    {
        output.resize(length);

        mbedtls_aes_context ctx;
        mbedtls_aes_init(&ctx);

        if (mbedtls_aes_setkey_enc(
                &ctx,
                aesKey,
                128) != 0) {

            mbedtls_aes_free(&ctx);
            return false;
        }

        uint8_t ivCopy[16];
        memcpy(ivCopy, aesIv, 16);

        int result = mbedtls_aes_crypt_cbc(
            &ctx,
            MBEDTLS_AES_ENCRYPT,
            length,
            ivCopy,
            input,
            output.data()
        );

        mbedtls_aes_free(&ctx);

        return result == 0;
    }


    bool aesDecrypt(
        const uint8_t *input,
        size_t length,
        const uint8_t aesKey[16],
        const uint8_t aesIv[16],
        std::vector<uint8_t> &output
    )
    {
        output.resize(length);

        mbedtls_aes_context ctx;
        mbedtls_aes_init(&ctx);

        if (mbedtls_aes_setkey_dec(
                &ctx,
                aesKey,
                128) != 0) {

            mbedtls_aes_free(&ctx);
            return false;
        }

        uint8_t ivCopy[16];
        memcpy(ivCopy, aesIv, 16);

        int result = mbedtls_aes_crypt_cbc(
            &ctx,
            MBEDTLS_AES_DECRYPT,
            length,
            ivCopy,
            input,
            output.data()
        );

        mbedtls_aes_free(&ctx);

        return result == 0;
    }


    // --------------------------------------------------------
    // JSON helpers
    // --------------------------------------------------------

    String makePayload(
        const String &method,
        JsonObject params,
        bool hasParams
    )
    {
        DynamicJsonDocument doc(1024);

        doc["method"] = method;

        if (hasParams) {
            doc["params"] = params;
        }

        String output;
        serializeJson(doc, output);

        return output;
    }


public:

    AuthProtocol(
        const String &addr,
        const String &user,
        const String &pass,
        uint32_t timeout = 5000
    )
        : address(addr),
          username(user),
          password(pass),
          session(addr, timeout)
    {
        memset(key, 0, sizeof(key));
        memset(iv, 0, sizeof(iv));
        memset(sig, 0, sizeof(sig));
        seq = 0;
    }


    // --------------------------------------------------------
    // Raw request
    // --------------------------------------------------------

    bool requestRaw(
        const String &path,
        const uint8_t *data,
        size_t dataLength,
        std::vector<uint8_t> &response
    )
    {
        return session.post(
            path,
            data,
            dataLength,
            response
        );
    }


    // --------------------------------------------------------
    // Initialize / handshake
    // --------------------------------------------------------

    bool Initialize()
    {
        uint8_t localSeed[16];

        for (int i = 0; i < 16; i += 4) {
            uint32_t r = esp_random();

            memcpy(
                localSeed + i,
                &r,
                4
            );
        }

        // ----------------------------------------------------
        // handshake1
        // ----------------------------------------------------

        std::vector<uint8_t> response;

        if (!requestRaw(
                "handshake1",
                localSeed,
                16,
                response)) {

            Serial.println(
                "handshake1 request failed"
            );

            return false;
        }

        if (response.size() < 48) {
            Serial.printf(
                "Handshake response too short: %u\n",
                (unsigned)response.size()
            );

            return false;
        }

        uint8_t remoteSeed[16];

        memcpy(
            remoteSeed,
            response.data(),
            16
        );

        uint8_t serverHash[32];

        memcpy(
            serverHash,
            response.data() + 16,
            32
        );

        // ----------------------------------------------------
        // Try credentials
        // ----------------------------------------------------

        struct Credential {
            String user;
            String pass;
        };

        Credential credentials[] = {
            { username, password },
            { "", "" },
            { "kasa@tp-link.net", "kasaSetup" }
        };

        uint8_t authHash[32];
        bool authenticated = false;

        for (auto &credential : credentials) {

            uint8_t ah[32];

            calcAuthHash(
                credential.user,
                credential.pass,
                ah
            );

            // SHA256(
            //   localSeed ||
            //   remoteSeed ||
            //   authHash
            // )

            uint8_t input[16 + 16 + 32];

            memcpy(input, localSeed, 16);
            memcpy(input + 16, remoteSeed, 16);
            memcpy(input + 32, ah, 32);

            uint8_t calculated[32];

            sha256(
                input,
                sizeof(input),
                calculated
            );

            if (memcmp(
                    calculated,
                    serverHash,
                    32) == 0) {

                memcpy(
                    authHash,
                    ah,
                    32
                );

                authenticated = true;

                Serial.printf(
                    "Authenticated using credential #%u\n",
                    (unsigned)(
                        &credential -
                        credentials
                    )
                );

                break;
            }
        }

        if (!authenticated) {
            Serial.println(
                "Authentication hash mismatch"
            );

            return false;
        }

        // ----------------------------------------------------
        // handshake2
        //
        // SHA256(
        //     remoteSeed ||
        //     localSeed ||
        //     authHash
        // )
        // ----------------------------------------------------

        uint8_t handshake2Input[16 + 16 + 32];

        memcpy(
            handshake2Input,
            remoteSeed,
            16
        );

        memcpy(
            handshake2Input + 16,
            localSeed,
            16
        );

        memcpy(
            handshake2Input + 32,
            authHash,
            32
        );

        uint8_t handshake2Hash[32];

        sha256(
            handshake2Input,
            sizeof(handshake2Input),
            handshake2Hash
        );

        std::vector<uint8_t> handshake2Response;

        if (!requestRaw(
                "handshake2",
                handshake2Hash,
                32,
                handshake2Response)) {

            Serial.println(
                "handshake2 failed"
            );

            return false;
        }

        // ----------------------------------------------------
        // key
        //
        // SHA256(
        //     "lsk" ||
        //     localSeed ||
        //     remoteSeed ||
        //     authHash
        // )[:16]
        // ----------------------------------------------------

        uint8_t keyInput[
            3 + 16 + 16 + 32
        ];

        memcpy(keyInput, "lsk", 3);
        memcpy(keyInput + 3, localSeed, 16);
        memcpy(keyInput + 19, remoteSeed, 16);
        memcpy(keyInput + 35, authHash, 32);

        uint8_t keyHash[32];

        sha256(
            keyInput,
            sizeof(keyInput),
            keyHash
        );

        memcpy(key, keyHash, 16);

        // ----------------------------------------------------
        // IV + initial sequence
        //
        // SHA256(
        //     "iv" ||
        //     localSeed ||
        //     remoteSeed ||
        //     authHash
        // )
        // ----------------------------------------------------

        uint8_t ivInput[
            2 + 16 + 16 + 32
        ];

        memcpy(ivInput, "iv", 2);
        memcpy(ivInput + 2, localSeed, 16);
        memcpy(ivInput + 18, remoteSeed, 16);
        memcpy(ivInput + 34, authHash, 32);

        uint8_t ivHash[32];

        sha256(
            ivInput,
            sizeof(ivInput),
            ivHash
        );

        memcpy(iv, ivHash, 12);

        // Python:
        //
        // self.seq = int.from_bytes(
        //     ivseq[-4:], "big"
        // )
        //
        // ESP32:
        //

        seq =
            ((uint32_t)ivHash[28] << 24) |
            ((uint32_t)ivHash[29] << 16) |
            ((uint32_t)ivHash[30] << 8) |
            ((uint32_t)ivHash[31]);

        // ----------------------------------------------------
        // Signature seed
        //
        // SHA256(
        //     "ldk" ||
        //     localSeed ||
        //     remoteSeed ||
        //     authHash
        // )[:28]
        // ----------------------------------------------------

        uint8_t sigInput[
            3 + 16 + 16 + 32
        ];

        memcpy(sigInput, "ldk", 3);
        memcpy(sigInput + 3, localSeed, 16);
        memcpy(sigInput + 19, remoteSeed, 16);
        memcpy(sigInput + 35, authHash, 32);

        uint8_t sigHash[32];

        sha256(
            sigInput,
            sizeof(sigInput),
            sigHash
        );

        memcpy(sig, sigHash, 28);

        initialized = true;

        Serial.println("P100 protocol initialized");

        Serial.print("Key: ");
        printHex(key, 16);

        Serial.print("IV: ");
        printHex(iv, 12);

        Serial.print("Seq: ");
        Serial.println(seq);

        return true;
    }


    // --------------------------------------------------------
    // Encrypt
    // --------------------------------------------------------

    bool encrypt(
        const uint8_t *data,
        size_t dataLength,
        std::vector<uint8_t> &output
    )
    {
        if (!initialized) {
            return false;
        }

        // Python:
        //
        // self.seq += 1
        //
        seq++;

        // Big endian sequence number.
        uint8_t seqBytes[4];

        seqBytes[0] = (seq >> 24) & 0xFF;
        seqBytes[1] = (seq >> 16) & 0xFF;
        seqBytes[2] = (seq >> 8) & 0xFF;
        seqBytes[3] = seq & 0xFF;

        // ----------------------------------------------------
        // PKCS#7 padding
        // ----------------------------------------------------

        size_t paddingLength =
            16 - (dataLength % 16);

        size_t paddedLength =
            dataLength + paddingLength;

        std::vector<uint8_t> padded(
            paddedLength
        );

        memcpy(
            padded.data(),
            data,
            dataLength
        );

        for (size_t i = dataLength;
             i < paddedLength;
             i++) {

            padded[i] =
                (uint8_t)paddingLength;
        }

        // ----------------------------------------------------
        // IV = 12 byte IV + 4 byte sequence
        // ----------------------------------------------------

        uint8_t fullIv[16];

        memcpy(fullIv, iv, 12);
        memcpy(fullIv + 12, seqBytes, 4);

        std::vector<uint8_t> ciphertext;

        if (!aesEncrypt(
                padded.data(),
                padded.size(),
                key,
                fullIv,
                ciphertext)) {

            return false;
        }

        // ----------------------------------------------------
        // signature:
        //
        // SHA256(
        //     sig ||
        //     seqBytes ||
        //     ciphertext
        // )
        // ----------------------------------------------------

        size_t signatureInputLength =
            28 + 4 + ciphertext.size();

        std::vector<uint8_t> signatureInput(
            signatureInputLength
        );

        memcpy(
            signatureInput.data(),
            sig,
            28
        );

        memcpy(
            signatureInput.data() + 28,
            seqBytes,
            4
        );

        memcpy(
            signatureInput.data() + 32,
            ciphertext.data(),
            ciphertext.size()
        );

        uint8_t signature[32];

        sha256(
            signatureInput.data(),
            signatureInput.size(),
            signature
        );

        // Result = 32 byte signature + ciphertext.
        output.resize(
            32 + ciphertext.size()
        );

        memcpy(
            output.data(),
            signature,
            32
        );

        memcpy(
            output.data() + 32,
            ciphertext.data(),
            ciphertext.size()
        );

        return true;
    }


    // --------------------------------------------------------
    // Decrypt
    // --------------------------------------------------------

    bool decrypt(
        const uint8_t *data,
        size_t dataLength,
        std::vector<uint8_t> &output
    )
    {
        if (dataLength < 32) {
            return false;
        }

        size_t ciphertextLength =
            dataLength - 32;

        if (ciphertextLength == 0 ||
            ciphertextLength % 16 != 0) {

            Serial.println(
                "Invalid ciphertext length"
            );

            return false;
        }

        // The response uses the current sequence number.
        uint8_t seqBytes[4];

        seqBytes[0] = (seq >> 24) & 0xFF;
        seqBytes[1] = (seq >> 16) & 0xFF;
        seqBytes[2] = (seq >> 8) & 0xFF;
        seqBytes[3] = seq & 0xFF;

        uint8_t fullIv[16];

        memcpy(fullIv, iv, 12);
        memcpy(fullIv + 12, seqBytes, 4);

        if (!aesDecrypt(
                data + 32,
                ciphertextLength,
                key,
                fullIv,
                output)) {

            return false;
        }

        // ----------------------------------------------------
        // Remove PKCS#7 padding
        // ----------------------------------------------------

        if (output.empty()) {
            return false;
        }

        uint8_t padding =
            output[output.size() - 1];

        if (padding == 0 ||
            padding > 16 ||
            padding > output.size()) {

            Serial.println(
                "Invalid PKCS#7 padding"
            );

            return false;
        }

        // Verify padding.
        for (size_t i = 0; i < padding; i++) {

            if (output[
                    output.size() - 1 - i
                ] != padding) {

                Serial.println(
                    "Invalid padding bytes"
                );

                return false;
            }
        }

        output.resize(
            output.size() - padding
        );

        return true;
    }


    // --------------------------------------------------------
    // Generic request
    // --------------------------------------------------------

    bool request(
        const String &method,
        JsonObject params,
        bool hasParams,
        DynamicJsonDocument &resultDocument
    )
    {
        if (!initialized) {
            if (!Initialize()) {
                return false;
            }
        }

        // ----------------------------------------------------
        // Build JSON payload
        // ----------------------------------------------------

        DynamicJsonDocument payloadDoc(1024);

        payloadDoc["method"] = method;

        if (hasParams) {
            payloadDoc["params"] = params;
        }

        String payload;

        serializeJson(
            payloadDoc,
            payload
        );

        // ----------------------------------------------------
        // Encrypt
        // ----------------------------------------------------

        std::vector<uint8_t> encrypted;

        if (!encrypt(
                (const uint8_t *)payload.c_str(),
                payload.length(),
                encrypted)) {

            return false;
        }

        // ----------------------------------------------------
        // URL parameter:
        //
        // /app/request?seq=XXXXXXXX
        // ----------------------------------------------------

        String path = "request?seq=";
        path += String(seq);

        std::vector<uint8_t> response;

        if (!requestRaw(
                path,
                encrypted.data(),
                encrypted.size(),
                response)) {

            return false;
        }

        // ----------------------------------------------------
        // Decrypt
        // ----------------------------------------------------

        std::vector<uint8_t> decrypted;

        if (!decrypt(
                response.data(),
                response.size(),
                decrypted)) {

            Serial.println(
                "Response decryption failed"
            );

            return false;
        }

        // Need a null-terminated JSON string.
        decrypted.push_back(0);

        DeserializationError error =
            deserializeJson(
                resultDocument,
                decrypted.data()
            );

        if (error) {

            Serial.print(
                "JSON decode failed: "
            );

            Serial.println(
                error.c_str()
            );

            return false;
        }

        int errorCode =
            resultDocument["error_code"] | -1;

        if (errorCode != 0) {

            Serial.printf(
                "P100 error_code: %d\n",
                errorCode
            );

            initialized = false;

            return false;
        }

        return true;
    }


    bool requestNoParams(
        const String &method,
        DynamicJsonDocument &result
    )
    {
        DynamicJsonDocument empty(16);

        JsonObject obj = empty.to<JsonObject>();

        return request(
            method,
            obj,
            false,
            result
        );
    }


    bool requestWithParams(
        const String &method,
        JsonObject params,
        DynamicJsonDocument &result
    )
    {
        return request(
            method,
            params,
            true,
            result
        );
    }
};


// ============================================================
// Device
// ============================================================

class P100
{
private:

    String address;
    String username;
    String password;

    uint32_t timeout;

    AuthProtocol *protocol = nullptr;

public:

    P100(
        const String &addr,
        const String &user,
        const String &pass,
        uint32_t timeoutMs = 5000
    )
        : address(addr),
          username(user),
          password(pass),
          timeout(timeoutMs)
    {
    }


    ~P100()
    {
        if (protocol) {
            delete protocol;
        }
    }


    void setAddress(const String &newAddr)
    {
        if (newAddr.length() == 0) {
            return;
        }

        if (protocol) {
            delete protocol;
            protocol = nullptr;
        }

        address = newAddr;
    }


    const String &getAddress() const
    {
        return address;
    }


    bool login()
    {
        if (protocol) {
            delete protocol;
            protocol = nullptr;
        }

        protocol = new AuthProtocol(
            address,
            username,
            password,
            timeout
        );

        if (!protocol) {
            return false;
        }

        if (!protocol->Initialize()) {
            delete protocol;
            protocol = nullptr;
            return false;
        }

        return true;
    }


    bool getDeviceInfo(
        DynamicJsonDocument &result
    )
    {
        if (!protocol) {
            if (!login()) {
                return false;
            }
        }

        return protocol->requestNoParams(
            "get_device_info",
            result
        );
    }


    bool setDeviceInfo(
        JsonObject params,
        DynamicJsonDocument &result
    )
    {
        if (!protocol) {
            if (!login()) {
                return false;
            }
        }

        return protocol->requestWithParams(
            "set_device_info",
            params,
            result
        );
    }


    bool getStatusAndMac(bool &status, String &macOut)
    {
        DynamicJsonDocument result(2048);

        if (!getDeviceInfo(result)) {
            return false;
        }

        JsonObject resultObject =
            result["result"].as<JsonObject>();

        status =
            resultObject["device_on"] | false;

        const char *mac = resultObject["mac"];
        if (mac && mac[0] != '\0') {
            macOut = String(mac);
        } else {
            macOut = "";
        }

        return true;
    }


    bool getStatus(bool &status)
    {
        String unusedMac;
        return getStatusAndMac(status, unusedMac);
    }


    bool setStatus(bool status)
    {
        DynamicJsonDocument paramsDoc(128);

        JsonObject params =
            paramsDoc.to<JsonObject>();

        params["device_on"] = status;

        DynamicJsonDocument result(2048);

        return setDeviceInfo(
            params,
            result
        );
    }


    bool turnOn()
    {
        return setStatus(true);
    }


    bool turnOff()
    {
        return setStatus(false);
    }
};
