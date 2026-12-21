package com.jaadugar.app;

import android.app.Activity;
import android.os.Bundle;
import android.graphics.Color;
import android.graphics.Typeface;
import android.view.Gravity;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import android.net.Uri;
import androidx.browser.customtabs.CustomTabsIntent;

public class MainActivity extends Activity {
    private static final String BASE = "https://babydoll3453.github.io/Jaadugar-comics/";
    private final int bg = Color.rgb(9, 6, 18), card = Color.rgb(27, 18, 42), accent = Color.rgb(190, 110, 255), white = Color.rgb(248, 245, 255);
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(bg); getWindow().setNavigationBarColor(bg);
        ScrollView scroll = new ScrollView(this); scroll.setFillViewport(true);
        LinearLayout root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setPadding(dp(22), dp(28), dp(22), dp(28)); root.setBackgroundColor(bg); scroll.addView(root);
        TextView brand = new TextView(this); brand.setText("✦  JAADUGAR"); brand.setTextColor(accent); brand.setTextSize(28); brand.setTypeface(Typeface.DEFAULT, Typeface.BOLD); root.addView(brand);
        TextView intro = new TextView(this); intro.setText("Har kahani mein ek raaz, har reel mein ek jaadu ✨\nComics • Kahani • Reels • Gallery"); intro.setTextColor(white); intro.setTextSize(15); intro.setPadding(0, dp(10), 0, dp(22)); root.addView(intro);
        addSection(root, "Explore JAADUGAR", "Website ka live content yahan se kholo.");
        addLink(root, "🏠  Home", ""); addLink(root, "🧭  Explore", "explore/"); addLink(root, "✍️  Stories", "stories/"); addLink(root, "📚  Comics", "comics/"); addLink(root, "📰  Articles", "articles/"); addLink(root, "🖼️  Gallery", "gallery/"); addLink(root, "🎬  Videos", "videos/"); addLink(root, "📱  Reels", "reels/"); addLink(root, "🔖  Saved / Bookmarks", "saved/"); addLink(root, "ℹ️  About JAADUGAR", "about/");
        TextView note = new TextView(this); note.setText("Content website se live open hota hai. Naye posts ke liye app update zaroori nahi."); note.setTextColor(Color.LTGRAY); note.setTextSize(12); note.setPadding(dp(4), dp(22), dp(4), dp(8)); root.addView(note);
        setContentView(scroll);
    }
    private void addSection(LinearLayout root, String title, String subtitle) {
        TextView h = new TextView(this); h.setText(title); h.setTextColor(white); h.setTextSize(20); h.setTypeface(Typeface.DEFAULT, Typeface.BOLD); root.addView(h);
        TextView s = new TextView(this); s.setText(subtitle); s.setTextColor(Color.LTGRAY); s.setTextSize(13); s.setPadding(0, dp(5), 0, dp(14)); root.addView(s);
    }
    private void addLink(LinearLayout root, String label, String path) {
        TextView item = new TextView(this); item.setText(label + "     ›"); item.setTextColor(white); item.setTextSize(16); item.setTypeface(Typeface.DEFAULT, Typeface.BOLD); item.setGravity(Gravity.CENTER_VERTICAL); item.setPadding(dp(16), dp(17), dp(16), dp(17)); item.setBackgroundColor(card);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2); lp.bottomMargin = dp(9); root.addView(item, lp); item.setOnClickListener(v -> openPage(path));
    }
    private void openPage(String path) {
        try { CustomTabsIntent tabs = new CustomTabsIntent.Builder().setToolbarColor(bg).setShowTitle(true).build(); tabs.launchUrl(this, Uri.parse(BASE + path)); }
        catch (Exception e) { Toast.makeText(this, "Page open nahi ho paya. Internet check karein.", Toast.LENGTH_LONG).show(); }
    }
    private int dp(int value) { return Math.round(value * getResources().getDisplayMetrics().density); }
}
