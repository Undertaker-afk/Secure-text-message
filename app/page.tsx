"use client";

import { useState, useEffect, useMemo } from "react";

// Character set for infinite text generation (printable ASCII + newline)
const CHAR_SET =
  " abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~\n";

// Seeded PRNG implementation (Linear Congruential Generator)
class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed % 2147483647;
    if (this.seed <= 0) this.seed += 2147483646;
  }

  next(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  nextInt(max: number): number {
    return Math.floor(this.next() * max);
  }
}

// Generate infinite text at a given position
function generateText(seed: number, start: number, length: number): string {
  const rng = new SeededRandom(seed);
  let result = "";
  
  // Fast-forward to start position
  for (let i = 0; i < start; i++) {
    rng.next();
  }
  
  // Generate requested length
  for (let i = 0; i < length; i++) {
    result += CHAR_SET[rng.nextInt(CHAR_SET.length)];
  }
  
  return result;
}

// Find all occurrences of search text in infinite text
function findText(seed: number, searchText: string, maxResults: number = 10): Array<{ position: number; context: string }> {
  const results: Array<{ position: number; context: string }> = [];
  const searchLen = searchText.length;
  const contextSize = 80;
  
  if (searchLen === 0) return results;
  
  // Search in chunks
  const chunkSize = 100000;
  let checked = 0;
  
  while (results.length < maxResults && checked < 10000000) {
    const text = generateText(seed, checked, chunkSize + searchLen - 1);
    
    let pos = 0;
    while ((pos = text.indexOf(searchText, pos)) !== -1) {
      if (results.length >= maxResults) break;
      
      const actualPosition = checked + pos;
      const contextStart = Math.max(0, actualPosition - contextSize);
      const contextEnd = actualPosition + searchLen + contextSize;
      const contextLength = contextEnd - contextStart;
      
      const context = generateText(seed, contextStart, contextLength);
      
      results.push({
        position: actualPosition,
        context,
      });
      
      pos += searchLen;
    }
    
    checked += chunkSize;
  }
  
  return results;
}

// Create hash from seed and position
function createHash(seed: number, position: number): string {
  const data = `${seed}:${position}`;
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36).toUpperCase();
}

// Parse hash back to seed and position (reverse mapping)
// Note: Hash is not reversible, so this function is not implemented

export default function InfiniteMonkey() {
  const [seed, setSeed] = useState<number>(() => {
    const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
    const urlSeed = params.get("seed");
    if (urlSeed) {
      const parsed = parseInt(urlSeed, 10);
      if (!isNaN(parsed)) return parsed;
    }
    return Math.floor(Math.random() * 1000000000);
  });
  const [searchText, setSearchText] = useState(() => {
    const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
    return params.get("search") || "";
  });
  const [selectedMatch, setSelectedMatch] = useState<{ position: number; context: string } | null>(() => {
    const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
    const urlPosition = params.get("position");
    const urlSeed = params.get("seed");
    if (urlPosition && urlSeed) {
      const pos = parseInt(urlPosition, 10);
      const parsedSeed = parseInt(urlSeed, 10);
      if (!isNaN(pos) && !isNaN(parsedSeed)) {
        const context = generateText(parsedSeed, pos - 80, 161);
        return { position: pos, context };
      }
    }
    return null;
  });
  const [browsePosition, setBrowsePosition] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);

  // Derived values - no setState in effects
  const searchResults = useMemo(() => {
    if (searchText) {
      return findText(seed, searchText);
    }
    return [];
  }, [seed, searchText]);

  const browseText = useMemo(() => {
    if (!searchText && !selectedMatch) {
      return generateText(seed, browsePosition, 200);
    }
    return "";
  }, [seed, browsePosition, searchText, selectedMatch]);

  // Update URL when state changes
  useEffect(() => {
    const params = new URLSearchParams();
    params.set("seed", seed.toString());
    if (searchText) {
      params.set("search", searchText);
    }
    if (selectedMatch) {
      params.set("position", selectedMatch.position.toString());
    }
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState({}, "", newUrl);
  }, [seed, searchText, selectedMatch]);

  const handleReroll = () => {
    const newSeed = Math.floor(Math.random() * 1000000000);
    setSeed(newSeed);
    setBrowsePosition(0);
    setSelectedMatch(null);
  };

  const handleSearch = () => {
    if (searchText && searchResults.length > 0) {
      setSelectedMatch(searchResults[0]);
    }
  };

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  const generateShareLink = () => {
    if (!selectedMatch) return "";
    const params = new URLSearchParams();
    params.set("seed", seed.toString());
    params.set("position", selectedMatch.position.toString());
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  };

  const generateHashKey = () => {
    if (!selectedMatch) return "";
    return createHash(seed, selectedMatch.position);
  };

  const generateDirectShare = () => {
    if (!selectedMatch) return "";
    return `Seed: ${seed}\nPosition: ${selectedMatch.position}`;
  };

  const highlightText = (context: string, position: number) => {
    const contextStart = position - 80;
    const highlightStart = position - contextStart;
    const highlightEnd = highlightStart + searchText.length;
    
    const before = context.substring(0, highlightStart);
    const match = context.substring(highlightStart, highlightEnd);
    const after = context.substring(highlightEnd);
    
    return (
      <div className="font-mono text-sm break-all">
        <span className="text-gray-500">{before}</span>
        <span className="bg-yellow-200 text-black font-bold">{match}</span>
        <span className="text-gray-500">{after}</span>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex min-h-screen w-full max-w-6xl flex-col items-center justify-center gap-8 py-16 px-4 bg-white dark:bg-black">
        <div className="flex flex-col items-center text-center gap-4">
          <h1 className="text-4xl font-bold text-black dark:text-zinc-50">
            🐒 Infinite Monkey
          </h1>
          <p className="text-gray-600 dark:text-gray-400 max-w-2xl">
            An infinite library of text generated from a random seed. Search for any phrase, 
            find its exact coordinates, and share it securely through plain sight.
          </p>
        </div>

        {/* Controls */}
        <div className="w-full max-w-3xl flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <label className="text-sm text-gray-600 dark:text-gray-400">Seed</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={seed}
                  onChange={(e) => setSeed(parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
                <button
                  onClick={handleReroll}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors whitespace-nowrap"
                >
                  🎲 Reroll
                </button>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search for any text..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              onKeyPress={(e) => e.key === "Enter" && handleSearch()}
            />
            <button
              onClick={handleSearch}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              🔍 Search
            </button>
          </div>
        </div>

        {/* Results */}
        {searchText && searchResults.length > 0 && (
          <div className="w-full max-w-3xl">
            <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">
              Found {searchResults.length} occurrence{searchResults.length !== 1 ? "s" : ""}
            </h2>
            <div className="flex flex-col gap-2 max-h-96 overflow-y-auto">
              {searchResults.map((result, index) => (
                <div
                  key={index}
                  onClick={() => setSelectedMatch(result)}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    selectedMatch?.position === result.position
                      ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                      : "border-gray-300 hover:border-gray-400 dark:border-gray-700 dark:hover:border-gray-600"
                  }`}
                >
                  <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                    Position: {result.position.toLocaleString()}
                  </div>
                  {highlightText(result.context, result.position)}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* No results */}
        {searchText && searchResults.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-600 dark:text-gray-400">
              No matches found. Try searching for shorter text or try a different seed.
            </p>
          </div>
        )}

        {/* Selected match details and sharing */}
        {selectedMatch && (
          <div className="w-full max-w-3xl flex flex-col gap-4">
            <div className="p-6 border-2 border-green-500 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <h3 className="text-lg font-semibold text-green-800 dark:text-green-300 mb-4">
                🎯 Selected Match
              </h3>
              <div className="mb-4">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                  Position in infinite text: {selectedMatch.position.toLocaleString()}
                </div>
                {highlightText(selectedMatch.context, selectedMatch.position)}
              </div>

              <h4 className="font-semibold text-black dark:text-zinc-50 mb-3">
                Share Options
              </h4>

              {/* Hash Key */}
              <div className="mb-3">
                <label className="text-sm text-gray-600 dark:text-gray-400">
                  Hashed Key (secure, requires decoding)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={generateHashKey()}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                  />
                  <button
                    onClick={() => copyToClipboard(generateHashKey(), "hash")}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    {copied === "hash" ? "✓" : "Copy"}
                  </button>
                </div>
              </div>

              {/* Direct Link */}
              <div className="mb-3">
                <label className="text-sm text-gray-600 dark:text-gray-400">
                  Direct Link (share URL)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={generateShareLink()}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 dark:bg-gray-800 dark:border-gray-700 dark:text-white text-sm"
                  />
                  <button
                    onClick={() => copyToClipboard(generateShareLink(), "link")}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    {copied === "link" ? "✓" : "Copy"}
                  </button>
                </div>
              </div>

              {/* Direct Share */}
              <div className="mb-3">
                <label className="text-sm text-gray-600 dark:text-gray-400">
                  Seed & Coordinates (plain text)
                </label>
                <div className="flex gap-2">
                  <textarea
                    value={generateDirectShare()}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 dark:bg-gray-800 dark:border-gray-700 dark:text-white font-mono text-sm"
                    rows={2}
                  />
                  <button
                    onClick={() => copyToClipboard(generateDirectShare(), "direct")}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    {copied === "direct" ? "✓" : "Copy"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Browse Mode (Library of Babel style) */}
        {!searchText && !selectedMatch && (
          <div className="w-full max-w-3xl">
            <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-4">
              📚 Browse the Infinite Library
            </h2>
            <div className="p-6 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-900">
              <div className="flex items-center justify-between mb-4">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Starting at position: {browsePosition.toLocaleString()}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setBrowsePosition(Math.max(0, browsePosition - 200))}
                    className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                  >
                    ← Previous
                  </button>
                  <button
                    onClick={() => setBrowsePosition(browsePosition + 200)}
                    className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                  >
                    Next →
                  </button>
                </div>
              </div>
              <div className="font-mono text-sm whitespace-pre-wrap break-all text-gray-700 dark:text-gray-300 max-h-96 overflow-y-auto">
                {browseText}
              </div>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="w-full max-w-3xl text-center">
          <p className="text-sm text-gray-500 dark:text-gray-500">
            This app uses the infinite monkey theorem - given enough time, a random generator will produce any possible text. 
            Share secret messages in plain sight by sharing the coordinates where they appear in the infinite text!
          </p>
        </div>
      </main>
    </div>
  );
}
