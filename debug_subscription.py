#!/usr/bin/env python3
"""
Debug script to check subscription status and database state
"""
import sys
import os
from sqlalchemy.orm import Session
from sqlalchemy import text

# Add the project root to Python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from database.connection import SessionLocal
from database.models import User, UserSubscription, SubscriptionTier

def check_database_schema():
    """Check if required columns exist"""
    print("=== Database Schema Check ===")
    db = SessionLocal()
    try:
        # Check if stripe_customer_id column exists
        result = db.execute(text("DESCRIBE users"))
        columns = [row[0] for row in result.fetchall()]
        
        print(f"User table columns: {columns}")
        
        if 'stripe_customer_id' in columns:
            print("✅ stripe_customer_id column exists")
        else:
            print("❌ stripe_customer_id column missing")
            print("Run this SQL to fix:")
            print("ALTER TABLE users ADD COLUMN stripe_customer_id VARCHAR(255) NULL;")
            print("CREATE UNIQUE INDEX ix_users_stripe_customer_id ON users(stripe_customer_id);")
        
        # Check user_subscriptions table
        result = db.execute(text("DESCRIBE user_subscriptions"))
        sub_columns = [row[0] for row in result.fetchall()]
        print(f"user_subscriptions table columns: {sub_columns}")
        
    except Exception as e:
        print(f"Error checking schema: {e}")
    finally:
        db.close()

def check_user_subscriptions():
    """Check current user subscriptions"""
    print("\n=== User Subscriptions Check ===")
    db = SessionLocal()
    try:
        # Get all users
        users = db.query(User).all()
        print(f"Total users: {len(users)}")
        
        for user in users:
            print(f"\nUser: {user.email}")
            print(f"  Subscription Tier: {user.subscription_tier}")
            
            # Check if user has stripe_customer_id (if column exists)
            if hasattr(user, 'stripe_customer_id'):
                print(f"  Stripe Customer ID: {user.stripe_customer_id}")
            else:
                print("  Stripe Customer ID: Column doesn't exist")
            
            # Check active subscriptions
            subscriptions = db.query(UserSubscription).filter(
                UserSubscription.user_id == user.id,
                UserSubscription.is_active == True
            ).all()
            
            print(f"  Active Subscriptions: {len(subscriptions)}")
            for sub in subscriptions:
                print(f"    - Tier: {sub.tier}")
                print(f"    - Stripe Sub ID: {sub.stripe_subscription_id}")
                print(f"    - Active: {sub.is_active}")
                print(f"    - Starts: {sub.starts_at}")
                print(f"    - Ends: {sub.ends_at}")
        
    except Exception as e:
        print(f"Error checking subscriptions: {e}")
    finally:
        db.close()

def test_subscription_api():
    """Test the subscription API endpoint"""
    print("\n=== Testing Subscription API ===")
    try:
        from api.services.subscription_service import subscription_service
        db = SessionLocal()
        
        # Get first user for testing
        user = db.query(User).first()
        if user:
            print(f"Testing with user: {user.email}")
            status = subscription_service.get_user_subscription_status(db, user.id)
            print(f"Subscription status: {status}")
        else:
            print("No users found")
            
    except Exception as e:
        print(f"Error testing API: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    print("YT-Notes Subscription Debug Tool")
    print("=" * 40)
    
    check_database_schema()
    check_user_subscriptions()
    test_subscription_api()
    
    print("\n=== Debug Complete ===")