// Search functionality for finding supporters
import { appContext } from '../config/appContext.js';
import { log, warn } from '../utils/logger.js';

class Search {
  constructor() {
    this.searchToggle = null;
    this.searchContainer = null;
    this.searchInput = null;
    this.searchClear = null;
    this.isSearchOpen = false;
    this.currentHighlights = [];
    this.supporters = [];
    this.supporterElements = new Map();
    // Index into currentHighlights of the supporter we're currently centered on,
    // used to cycle through multi-match results with Enter.
    this.currentMatchIndex = 0;
    
    this.init();
  }

  init() {
    // Get DOM elements
    this.searchToggle = document.getElementById('search-toggle');
    this.searchContainer = document.getElementById('search-container');
    this.searchInput = document.getElementById('search-input');
    this.searchClear = document.getElementById('search-clear');

    if (!this.searchToggle || !this.searchContainer || !this.searchInput || !this.searchClear) {
      warn('Search: Required DOM elements not found');
      return;
    }

    // Bind event listeners
    this.searchToggle.addEventListener('click', () => this.toggleSearch());
    // The X button: if there's text, clear it; if the input is already empty, close the search.
    this.searchClear.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.searchInput.value.trim()) {
        this.clearSearch();
        this.searchInput.focus();
      } else {
        this.toggleSearch(); // closes if open
      }
    });
    this.searchInput.addEventListener('input', (e) => this.handleSearch(e.target.value));
    this.searchInput.addEventListener('keydown', (e) => this.handleKeydown(e));

    // Close search when clicking outside
    document.addEventListener('click', (e) => this.handleOutsideClick(e));

    log('🔍 Search: Initialized');
  }

  // Set supporters data and elements for searching
  setSupporters(supporters, supporterElements) {
    this.supporters = supporters;
    this.supporterElements = supporterElements;
    log(`🔍 Search: Loaded ${supporters.length} supporters for searching`);
  }

  toggleSearch() {
    this.isSearchOpen = !this.isSearchOpen;
    
    if (this.isSearchOpen) {
      this.searchContainer.classList.remove('hidden');
      // Focus input after animation
      setTimeout(() => {
        this.searchInput.focus();
      }, 100);
    } else {
      this.searchContainer.classList.add('hidden');
      this.clearSearch();
    }
  }

  handleOutsideClick(e) {
    if (this.isSearchOpen && 
        !this.searchContainer.contains(e.target) && 
        !this.searchToggle.contains(e.target)) {
      this.toggleSearch();
    }
  }

  handleKeydown(e) {
    if (e.key === 'Escape') {
      this.toggleSearch();
    } else if (e.key === 'Enter') {
      // Cycle through matches: if there are multiple, advance to the next on Enter.
      if (this.currentHighlights.length > 0) {
        this.currentMatchIndex = (this.currentMatchIndex + 1) % this.currentHighlights.length;
        this.centerOnSupporter(this.currentHighlights[this.currentMatchIndex]);
        this.updateMatchCounter();
      }
    }
  }

  // Render "1 of N" indicator inside the search bar when multi-match.
  updateMatchCounter() {
    if (!this.searchContainer) return;
    let counter = this.searchContainer.querySelector('.search-match-counter');
    if (this.currentHighlights.length > 1) {
      if (!counter) {
        counter = document.createElement('span');
        counter.className = 'search-match-counter';
        // Insert before the clear button if it exists, else append
        if (this.searchClear && this.searchClear.parentNode === this.searchContainer) {
          this.searchContainer.insertBefore(counter, this.searchClear);
        } else {
          this.searchContainer.appendChild(counter);
        }
      }
      counter.textContent = `${this.currentMatchIndex + 1} of ${this.currentHighlights.length}`;
    } else if (counter) {
      counter.remove();
    }
  }

  handleSearch(query) {
    // Clear previous highlights
    this.clearHighlights();

    if (!query.trim()) {
      return;
    }

    const searchTerm = query.toLowerCase().trim();
    const matches = [];

    // Search through supporters
    this.supporters.forEach(supporter => {
      const searchableText = [
        supporter.backer?.name || '',
        supporter.backer?.socialhandle || '',
        supporter.backer?.tier || '',
        supporter.id || ''
      ].join(' ').toLowerCase();

      if (searchableText.includes(searchTerm)) {
        matches.push(supporter);
      }
    });

    log(`🔍 Search: Found ${matches.length} matches for "${query}"`);

    // Highlight matches
    matches.forEach(supporter => {
      this.highlightSupporter(supporter);
    });

    // Reset cycling index for the new result set
    this.currentMatchIndex = 0;
    this.updateMatchCounter();

    // Always jump to the first match (single or multi); user can press Enter to cycle.
    if (matches.length >= 1) {
      setTimeout(() => {
        this.centerOnSupporter(matches[0]);
      }, 300);
    }
  }

  highlightSupporter(supporter) {
    const element = this.supporterElements.get(supporter.id);
    if (element) {
      element.classList.add('search-highlight');
      this.currentHighlights.push(supporter);
      log(`✨ Search: Highlighted ${supporter.backer?.name || supporter.id}`, element);
    } else {
      warn(`⚠️ Search: Element not found for ${supporter.id}`);
    }
  }

  clearHighlights() {
    this.currentHighlights.forEach(supporter => {
      const element = this.supporterElements.get(supporter.id);
      if (element) {
        element.classList.remove('search-highlight');
      }
    });
    this.currentHighlights = [];
  }

  clearSearch() {
    this.searchInput.value = '';
    this.clearHighlights();
    this.currentMatchIndex = 0;
    this.updateMatchCounter();
  }

  centerOnSupporter(supporter) {
    const element = this.supporterElements.get(supporter.id);
    if (!element) return;

    // Get element position
    const rect = element.getBoundingClientRect();
    const elementX = rect.left + rect.width / 2;
    const elementY = rect.top + rect.height / 2;

    // Calculate scroll position to center the element
    const viewportCenterX = window.innerWidth / 2;
    const viewportCenterY = window.innerHeight / 2;

    const targetScrollX = window.scrollX + (elementX - viewportCenterX);
    const targetScrollY = window.scrollY + (elementY - viewportCenterY);

    // Smooth scroll to center the supporter
    window.scrollTo({
      left: Math.max(0, targetScrollX),
      top: Math.max(0, targetScrollY),
      behavior: 'smooth'
    });

    log(`🎯 Search: Centered on ${supporter.backer?.name || supporter.id}`);
  }

  showAllMatches(matches) {
    if (matches.length === 0) return;

    // Get all element positions
    const positions = matches.map(supporter => {
      const element = this.supporterElements.get(supporter.id);
      if (!element) return null;
      
      const rect = element.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2 + window.scrollX,
        y: rect.top + rect.height / 2 + window.scrollY,
        supporter
      };
    }).filter(pos => pos !== null);

    if (positions.length === 0) return;

    // Calculate bounding box of all matches
    const minX = Math.min(...positions.map(p => p.x));
    const maxX = Math.max(...positions.map(p => p.x));
    const minY = Math.min(...positions.map(p => p.y));
    const maxY = Math.max(...positions.map(p => p.y));

    // Calculate center point
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    // Calculate required zoom to fit all matches (with some padding)
    const width = maxX - minX + 400; // Add padding
    const height = maxY - minY + 400; // Add padding
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // For now, just center on the middle point
    // TODO: Could add zoom functionality later
    const targetScrollX = centerX - viewportWidth / 2;
    const targetScrollY = centerY - viewportHeight / 2;

    // Smooth scroll to show all matches
    window.scrollTo({
      left: Math.max(0, targetScrollX),
      top: Math.max(0, targetScrollY),
      behavior: 'smooth'
    });

    log(`🎯 Search: Showing ${matches.length} matches in view (center: ${Math.round(centerX)}, ${Math.round(centerY)})`);
  }

  // Public method to search programmatically
  search(query) {
    if (!this.isSearchOpen) {
      this.toggleSearch();
    }
    this.searchInput.value = query;
    this.handleSearch(query);
  }
}

// Create and export singleton instance
const searchInstance = new Search();

// Expose via appContext for debugging (e.g. appContext.search)
appContext.search = searchInstance;

export default searchInstance;
