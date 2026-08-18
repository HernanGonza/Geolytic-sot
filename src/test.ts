// This file is required by karma.conf.js and loads recursively all the .spec and framework files

// Polyfill for 'global' variable (Node.js global that doesn't exist in browser)
if (typeof (window as any).global === 'undefined') {
  (window as any).global = window;
}

import 'zone.js/testing';
import { getTestBed } from '@angular/core/testing';
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting
} from '@angular/platform-browser-dynamic/testing';

declare const require: {
  context(path: string, deep?: boolean, filter?: RegExp): {
    <T>(id: string): T;
    keys(): string[];
  };
};

// Mock AdminLTE and jQuery to prevent initialization errors during tests
// This must be done before AdminLTE scripts are loaded
if (typeof window !== 'undefined') {
  // Create a safe mock for AdminLTE.IFrame._initFrameElement
  const safeInitFrameElement = function(this: any) {
    // Do nothing - prevent errors
    return this;
  };
  
  // Intercept AdminLTE when it's set
  let adminLTEMock: any = null;
  Object.defineProperty(window, 'AdminLTE', {
    configurable: true,
    enumerable: true,
    get: function() {
      if (!adminLTEMock) {
        // Return a safe mock if AdminLTE hasn't been set yet
        return {
          IFrame: {
            _initFrameElement: safeInitFrameElement,
            _jQueryInterface: function() { return this; }
          },
          options: {
            enableControlSidebar: false,
            enableSidebarPushMenu: false,
            enableBoxWidget: false
          }
        };
      }
      return adminLTEMock;
    },
    set: function(value) {
      // Intercept AdminLTE when it's set and mock the problematic method
      if (value && value.IFrame) {
        if (value.IFrame._initFrameElement) {
          const originalInit = value.IFrame._initFrameElement;
          value.IFrame._initFrameElement = function() {
            try {
              // Only execute if we have valid elements
              if (this && this.element && this.element.getAttribute) {
                return originalInit.call(this);
              }
            } catch (e) {
              // Ignore errors in test environment
            }
            return this;
          };
        } else {
          value.IFrame._initFrameElement = safeInitFrameElement;
        }
      }
      adminLTEMock = value;
    }
  });
  
  // Intercept jQuery ready immediately and after delay
  const interceptJQueryReady = () => {
    if ((window as any).$ && (window as any).$.fn && (window as any).$.fn.ready) {
      const originalReady = (window as any).$.fn.ready;
      (window as any).$.fn.ready = function(fn?: any) {
        if (fn && typeof fn === 'function') {
          const fnStr = fn.toString();
          // Skip AdminLTE initialization
          if (fnStr.includes('AdminLTE') || fnStr.includes('IFrame') || fnStr.includes('_initFrameElement') || fnStr.includes('autoIframeMode')) {
            return this;
          }
        }
        return originalReady.call(this, fn);
      };
    }
    if ((window as any).jQuery && (window as any).jQuery.fn && (window as any).jQuery.fn.ready) {
      const originalReady = (window as any).jQuery.fn.ready;
      (window as any).jQuery.fn.ready = function(fn?: any) {
        if (fn && typeof fn === 'function') {
          const fnStr = fn.toString();
          if (fnStr.includes('AdminLTE') || fnStr.includes('IFrame') || fnStr.includes('_initFrameElement') || fnStr.includes('autoIframeMode')) {
            return this;
          }
        }
        return originalReady.call(this, fn);
      };
    }
  };
  
  // Try to intercept immediately
  interceptJQueryReady();
  
  // Also intercept after delays in case jQuery/AdminLTE loads later
  setTimeout(interceptJQueryReady, 0);
  setTimeout(interceptJQueryReady, 50);
  setTimeout(interceptJQueryReady, 100);
  setTimeout(interceptJQueryReady, 200);
  
  // Final safety check - intercept AdminLTE.IFrame after everything loads
  setTimeout(() => {
    if ((window as any).AdminLTE && (window as any).AdminLTE.IFrame) {
      const originalInit = (window as any).AdminLTE.IFrame._initFrameElement;
      (window as any).AdminLTE.IFrame._initFrameElement = function() {
        try {
          if (this && this.element && this.element.getAttribute) {
            return originalInit.call(this);
          }
        } catch (e) {
          // Ignore errors
        }
        return this;
      };
    }
  }, 500);
}

// First, initialize the Angular testing environment.
getTestBed().initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting(),
);

// Then we find all the tests.
const context = require.context('./', true, /\.spec\.ts$/);
// And load the modules.
context.keys().map(context);
