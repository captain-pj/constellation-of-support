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
    this.searchClear.addEventListener('click', () => this.clearSearch());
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
      // If there's exactly one result, center on it
      if (this.currentHighlights.length === 1) {
        this.centerOnSupporter(this.currentHighlights[0]);
      }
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

    // Handle different result counts
    if (matches.length === 1) {
      // Single match: center on it after a brief delay
      setTimeout(() => {
        this.centerOnSupporter(matches[0]);
      }, 500);
    } else if (matches.length > 1 && matches.length <= 10) {
      // Multiple matches (but not too many): show them all
      setTimeout(() => {
        this.showAllMatches(matches);
      }, 500);
    } else if (matches.length > 10) {
      // Too many matches: just center on the first one and show count
      log(`🔍 Search: Too many results (${matches.length}). Showing first match. Try a more specific search.`);
      setTimeout(() => {
        this.centerOnSupporter(matches[0]);
      }, 500);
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
