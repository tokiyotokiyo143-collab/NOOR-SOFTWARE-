package com.annoor.service;

import android.util.Base64;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.PrintWriter;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;

import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

/**
 * Sends one plain-text email through Gmail using the shop's own address and a
 * Gmail app password that the shop keeper typed into the app once.
 *
 * Nothing here is hard-coded per shop: the address and the app password come
 * from the app's own private settings on that phone, so every shopkeeper's mail
 * leaves from their own account.
 *
 * The password is never logged, never returned to the page and never stored
 * anywhere except that phone's private settings.
 */
public class SmtpMail {

    public static final String HOST = "smtp.gmail.com";
    public static final int PORT = 465;

    public static class Result {
        public boolean ok;
        public String error = "";
        public boolean authFailed;
    }

    /** Returns null on success, or a short human message describing what went wrong. */
    public static Result send(String from, String appPassword, String to,
                              String subject, String body) {
        Result r = new Result();
        Socket plain = null;
        SSLSocket s = null;
        try {
            if (from == null || from.trim().isEmpty()) {
                r.error = "No sending address saved.";
                return r;
            }
            if (appPassword == null || appPassword.trim().isEmpty()) {
                r.error = "No app password saved.";
                return r;
            }
            if (to == null || !to.contains("@")) {
                r.error = "This customer has no email address.";
                return r;
            }

            plain = new Socket();
            plain.connect(new InetSocketAddress(HOST, PORT), 15000);
            plain.setSoTimeout(25000);
            SSLSocketFactory f = (SSLSocketFactory) SSLSocketFactory.getDefault();
            s = (SSLSocket) f.createSocket(plain, HOST, PORT, true);
            s.startHandshake();

            BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8));
            OutputStream os = s.getOutputStream();
            PrintWriter out = new PrintWriter(new java.io.OutputStreamWriter(os, StandardCharsets.UTF_8));

            if (!ok(in, "220")) { r.error = "Gmail did not answer."; return r; }
            say(out, "EHLO noor");
            if (!ok(in, "250")) { r.error = "Gmail refused the greeting."; return r; }

            say(out, "AUTH LOGIN");
            if (!ok(in, "334")) { r.error = "Gmail refused to start sign-in."; return r; }
            say(out, b64(from.trim()));
            if (!ok(in, "334")) { r.error = "Gmail refused the address."; return r; }
            say(out, b64(appPassword.replace(" ", "").trim()));
            String auth = read(in);
            if (!auth.startsWith("235")) {
                r.authFailed = true;
                r.error = "Gmail refused the app password.";
                return r;
            }

            say(out, "MAIL FROM:<" + from.trim() + ">");
            if (!ok(in, "250")) { r.error = "Gmail refused the sender."; return r; }
            say(out, "RCPT TO:<" + to.trim() + ">");
            if (!ok(in, "250")) { r.error = "Gmail refused the customer address."; return r; }
            say(out, "DATA");
            if (!ok(in, "354")) { r.error = "Gmail refused the message."; return r; }

            String clean = body == null ? "" : body.replace("\r\n", "\n").replace("\n", "\r\n");
            out.print("From: " + from.trim() + "\r\n");
            out.print("To: " + to.trim() + "\r\n");
            out.print("Subject: " + (subject == null ? "" : subject) + "\r\n");
            out.print("MIME-Version: 1.0\r\n");
            out.print("Content-Type: text/plain; charset=UTF-8\r\n");
            out.print("\r\n");
            out.print(clean);
            out.print("\r\n.\r\n");
            out.flush();
            if (!ok(in, "250")) { r.error = "Gmail did not accept the message."; return r; }
            say(out, "QUIT");
            r.ok = true;
            return r;
        } catch (Exception e) {
            r.error = "Could not reach Gmail. Check the phone's internet.";
            return r;
        } finally {
            try { if (s != null) s.close(); } catch (Exception ignored) { }
            try { if (plain != null) plain.close(); } catch (Exception ignored) { }
        }
    }

    private static void say(PrintWriter out, String line) {
        out.print(line + "\r\n");
        out.flush();
    }

    private static String read(BufferedReader in) throws Exception {
        String line = in.readLine();
        return line == null ? "" : line;
    }

    private static boolean ok(BufferedReader in, String code) throws Exception {
        String line = read(in);
        while (line.length() >= 4 && line.charAt(3) == '-') line = read(in);
        return line.startsWith(code);
    }

    private static String b64(String s) {
        return Base64.encodeToString(s.getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP);
    }
}
